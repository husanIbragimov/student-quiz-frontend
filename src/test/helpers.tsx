import { QueryClientProvider } from '@tanstack/react-query'
import { render } from '@testing-library/react'
import { MemoryRouter, useNavigate, type NavigateFunction } from 'react-router'
import { vi } from 'vitest'
import { AppRoutes } from '../App'
import { forgetTokens } from '../api/client'
import { createQueryClient } from '../api/hooks'
import type { Me } from '../api/types'

export const ME: Me = {
  id: 1,
  full_name: 'Ali',
  is_superuser: false,
  language: 'uz',
  theme: 'light',
  referral_link: 'https://t.me/bot?startapp=r_12345678',
  referral_count: 3,
}

export const page = <T,>(items: T[]) => ({ items, total: items.length, page: 1, size: 20 })

export type Call = { method: string; path: string; body: unknown; token?: string }
type Reply = unknown | ((call: Call) => unknown)

/** Runs the app as if inside Telegram. `back` presses its back button. */
export function mockTelegram(version = true) {
  const none = () => {}
  const handlers = new Set<() => void>()
  const closing = { confirm: false }
  window.Telegram = {
    WebApp: {
      initData: 'signed', initDataUnsafe: {}, colorScheme: 'dark', ready: none, expand: none,
      isVersionAtLeast: () => version, disableVerticalSwipes: none, openTelegramLink: none,
      showConfirm: (_, callback) => callback(true),
      enableClosingConfirmation: () => { closing.confirm = true },
      disableClosingConfirmation: () => { closing.confirm = false },
      setHeaderColor: none, setBackgroundColor: none, onEvent: none, offEvent: none,
      BackButton: {
        show: none, hide: none,
        onClick: (handler) => handlers.add(handler),
        offClick: (handler) => handlers.delete(handler),
      },
    },
  }
  return { closing, back: () => handlers.forEach((handler) => handler()) }
}

/** An answer with an error status. */
export class Fail {
  readonly status: number
  readonly code: string
  constructor(status: number, code: string) {
    this.status = status
    this.code = code
  }
}

/** Replaces the server. Keys look like "GET /users/me"; the query string is left out. */
export function mockApi(replies: Record<string, Reply>): Call[] {
  forgetTokens()
  const calls: Call[] = []
  const all: Record<string, Reply> = {
    'POST /auth/telegram': { access_token: 'a', refresh_token: 'r' },
    'GET /users/me': ME,
    'GET /category/list': page([]),
    ...replies,
  }
  vi.stubGlobal('fetch', async (url: string, init: RequestInit) => {
    const path = url.replace('/api/v1', '')
    const call: Call = {
      method: init.method!,
      path,
      body: typeof init.body === 'string' ? JSON.parse(init.body) : init.body,
      token: (init.headers as Record<string, string>).Authorization,
    }
    calls.push(call)
    const key = `${call.method} ${path.split('?')[0]}`
    if (!(key in all)) throw new Error(`Unexpected request: ${key}`)
    const reply = all[key]
    const data = typeof reply === 'function' ? await reply(call) : reply
    if (data instanceof Fail) {
      return new Response(JSON.stringify({ code: data.code }), { status: data.status })
    }
    return new Response(data === undefined ? null : JSON.stringify(data), {
      status: data === undefined ? 204 : 200,
    })
  })
  return calls
}

export function renderAt(path: string) {
  let navigate: NavigateFunction
  function Navigator() {
    navigate = useNavigate()
    return null
  }
  const view = render(
    <QueryClientProvider client={createQueryClient()}>
      <MemoryRouter initialEntries={[path]}>
        <Navigator />
        <AppRoutes />
      </MemoryRouter>
    </QueryClientProvider>,
  )
  return { ...view, navigate: (to: string) => navigate(to) }
}
