import { expect, test, vi } from 'vitest'
import { Fail, mockApi } from '../test/helpers'
import { api, ApiError } from './client'

const denied = new Fail(401, 'unauthorized')

/** The server accepts only the token `good`. */
const guarded = (good: string) => (call: { token?: string }) =>
  call.token === `Bearer ${good}` ? { ok: true } : denied

test('renews the tokens once for parallel requests and repeats them', async () => {
  const calls = mockApi({
    'GET /x': guarded('new'),
    'POST /auth/refresh': { access_token: 'new', refresh_token: 'r2' },
  })
  const answers = await Promise.all([api('GET', '/x'), api('GET', '/x')])
  expect(answers).toEqual([{ ok: true }, { ok: true }])
  expect(calls.filter((c) => c.path === '/auth/refresh')).toHaveLength(1)
  expect(calls.filter((c) => c.path === '/auth/telegram')).toHaveLength(1)
})

test('signs in again when the refresh token is too old', async () => {
  let n = 0
  mockApi({
    'GET /x': guarded('second'),
    'POST /auth/telegram': () => ({ access_token: n++ ? 'second' : 'first', refresh_token: 'r' }),
    'POST /auth/refresh': denied,
  })
  expect(await api('GET', '/x')).toEqual({ ok: true })
  expect(n).toBe(2)
})

test('reports errors by their code', async () => {
  mockApi({ 'GET /x': new Fail(404, 'quiz_not_found') })
  await expect(api('GET', '/x')).rejects.toMatchObject({ status: 404, code: 'quiz_not_found' })
})

test('no connection is a temporary error', async () => {
  vi.stubGlobal('fetch', () => Promise.reject(new TypeError('failed')))
  const error = await api('GET', '/x').catch((e) => e)
  expect(error).toBeInstanceOf(ApiError)
  expect(error).toMatchObject({ code: 'network', isTemporary: true })
})
