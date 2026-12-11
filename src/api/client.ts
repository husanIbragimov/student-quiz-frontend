import { initData } from '../telegram/telegram'

const BASE = '/api/v1'

/** `status` is 0 when there was no answer at all. */
export class ApiError extends Error {
  readonly status: number
  readonly code: string

  constructor(status: number, code: string) {
    super(`${status} ${code}`)
    this.status = status
    this.code = code
  }

  /** Trying once more may help. */
  get isTemporary(): boolean {
    return this.status === 0 || this.status === 429 || this.status >= 500
  }
}

type Tokens = { access_token: string; refresh_token: string }

// Only in memory: the next start signs in again with fresh initData.
let tokens: Tokens | null = null
let renewing: Promise<Tokens> | null = null

export function forgetTokens(): void {
  tokens = null
  renewing = null
}

async function send<T>(method: string, path: string, body?: unknown, token?: string): Promise<T> {
  const headers: Record<string, string> = {}
  if (token) headers.Authorization = `Bearer ${token}`
  const isForm = body instanceof FormData
  if (body !== undefined && !isForm) headers['Content-Type'] = 'application/json'

  // AbortSignal.timeout() is too new for old phones.
  const abort = new AbortController()
  const timer = setTimeout(() => abort.abort(), isForm ? 120_000 : 20_000)
  let response: Response
  let data
  try {
    response = await fetch(BASE + path, {
      method,
      headers,
      body: isForm || body === undefined ? body : JSON.stringify(body),
      signal: abort.signal,
    })
    const text = await response.text()
    data = text ? JSON.parse(text) : undefined
  } catch (error) {
    // A page of a proxy instead of JSON means the server is down, too.
    throw new ApiError(0, error instanceof SyntaxError ? 'server_error' : 'network')
  } finally {
    clearTimeout(timer)
  }
  if (!response.ok) throw new ApiError(response.status, data?.code ?? 'server_error')
  return data as T
}

async function renew(): Promise<Tokens> {
  if (tokens) {
    const body = { refresh_token: tokens.refresh_token }
    try {
      return await send<Tokens>('POST', '/auth/refresh', body)
    } catch (error) {
      if (error instanceof ApiError && error.isTemporary) throw error
      tokens = null // too old: sign in again
    }
  }
  return send<Tokens>('POST', '/auth/telegram', { init_data: initData() })
}

/** `rejected` is the access token the server has just refused. */
async function getTokens(rejected?: string): Promise<Tokens> {
  if (tokens && tokens.access_token !== rejected) return tokens
  // One renewal for all waiting requests: a refresh token works only once.
  renewing ??= renew().finally(() => {
    renewing = null
  })
  tokens = await renewing
  return tokens
}

export async function api<T = void>(method: string, path: string, body?: unknown): Promise<T> {
  const { access_token } = await getTokens()
  try {
    return await send<T>(method, path, body, access_token)
  } catch (error) {
    if (!(error instanceof ApiError) || error.status !== 401) throw error
    const fresh = await getTokens(access_token)
    return send<T>(method, path, body, fresh.access_token)
  }
}
