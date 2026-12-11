import { act, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, expect, test } from 'vitest'
import App from '../App'
import i18n from '../i18n'
import { ME, mockApi, page, renderAt } from '../test/helpers'

afterEach(async () => {
  delete window.Telegram
  window.history.replaceState(null, '', '/')
  await act(() => i18n.changeLanguage('uz'))
})

function renderApp(path: string) {
  const none = () => {}
  window.history.replaceState(null, '', `/dashbot${path}`)
  window.Telegram = {
    WebApp: {
      initData: 'signed', initDataUnsafe: {}, colorScheme: 'dark', ready: none, expand: none,
      isVersionAtLeast: () => false, disableVerticalSwipes: none, openTelegramLink: none,
      showConfirm: none, setHeaderColor: none, setBackgroundColor: none, onEvent: none, offEvent: none,
      BackButton: { show: none, hide: none, onClick: none, offClick: none },
    },
  }
  return render(<App />)
}

test('the language changes at once and is saved', async () => {
  const calls = mockApi({ 'PATCH /users/me': { ...ME, language: 'ru' } })
  renderApp('/profile')
  await userEvent.click(await screen.findByRole('radio', { name: 'Русский' }))
  expect(await screen.findByText('Пригласить друзей')).toBeTruthy()
  expect(calls.find((c) => c.method === 'PATCH')!.body).toEqual({ language: 'ru' })
})

test('the theme changes, and the system one follows Telegram', async () => {
  mockApi({
    'PATCH /users/me': ({ body }: { body: unknown }) => ({ ...ME, ...(body as object) }),
  })
  renderApp('/profile')
  const theme = () => document.documentElement.dataset.theme
  await userEvent.click(await screen.findByRole('radio', { name: 'Yorug‘' }))
  await waitFor(() => expect(theme()).toBe('light'))
  await userEvent.click(screen.getByRole('radio', { name: 'Tizim' }))
  await waitFor(() => expect(theme()).toBe('dark'))
})

test('HTML inside Markdown stays text', async () => {
  const body = '**qalin** <img src=x onerror=alert(1)> [x](javascript:alert(1))'
  mockApi({ 'GET /content/terms': [{ id: 1, title: 'T', body }] })
  const { container } = renderAt('/content/terms')
  expect((await screen.findByText('qalin')).tagName).toBe('STRONG')
  expect(container.querySelector('img')).toBeNull()
  expect(container.querySelector('a')?.getAttribute('href') ?? '').not.toContain('javascript')
})

test('only an admin sees the admin section', async () => {
  mockApi({})
  const first = renderAt('/profile')
  await screen.findByText('Qanday ishlaydi')
  expect(screen.queryByText('Admin bo‘limi')).toBeNull()
  first.unmount()

  mockApi({ 'GET /users/me': { ...ME, is_superuser: true }, 'GET /admin/content': page([]) })
  renderAt('/profile')
  expect(await screen.findByText('Admin bo‘limi')).toBeTruthy()
})
