import { act, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, test, vi } from 'vitest'
import { Fail, mockApi, renderAt, type Call } from '../test/helpers'

const option = (id: number, text: string) => ({ id, text, image: null })
const QUESTIONS = [
  { id: 1, text: 'Birinchi', image: null, multiple: false, options: [option(11, 'A'), option(12, 'B')] },
  { id: 2, text: 'Ikkinchi', image: null, multiple: true, options: [option(21, 'C'), option(22, 'D')] },
]
const ATTEMPT = { id: 7, status: 'in_progress', quiz_title: 'Algebra', questions: QUESTIONS, answers: {} }
const right = [12, 21, 22]
const RESULT = {
  ...ATTEMPT, status: 'finished', total: 25, correct_count: 23, percent: 92, grade: 5,
  answers: { 1: [11], 2: [21, 22] },
  questions: QUESTIONS.map((q) => ({
    ...q, options: q.options.map((o) => ({ ...o, is_correct: right.includes(o.id) })),
  })),
  quiz: { id: 5, code: 'abcdefghij', share_url: 'https://t.me/x', can_rate: true, my_rating: null },
}
const button = (name: string) => screen.getByRole<HTMLButtonElement>('button', { name })

test('one right answer is a radio, several are checkboxes', async () => {
  const calls = mockApi({
    'GET /attempts/7': ATTEMPT, 'PUT /attempts/7/answers/1': {}, 'PUT /attempts/7/answers/2': {},
  })
  renderAt('/attempts/7')
  await userEvent.click((await screen.findAllByRole('radio'))[1])
  expect(screen.queryByText('Bir nechta javob')).toBeNull()
  await userEvent.click(button('Keyingi'))
  expect(screen.getByText('Bir nechta javob')).toBeTruthy()
  for (const box of screen.getAllByRole('checkbox')) await userEvent.click(box)
  await waitFor(() => expect(button('Yakunlash').disabled).toBe(false))
  const sent = calls.filter((c) => c.method === 'PUT').map((c) => c.body)
  expect(sent[0]).toEqual({ option_ids: [12] })
  expect(sent.at(-1)).toEqual({ option_ids: [21, 22] })
})

test('an answer that was not saved is sent again, and finishing waits for it', async () => {
  let online = false
  const last = { ...ATTEMPT, questions: [QUESTIONS[0]] }
  mockApi({
    'GET /attempts/7': last,
    'PUT /attempts/7/answers/1': () => (online ? {} : new Fail(503, 'service_unavailable')),
  })
  vi.useFakeTimers({ shouldAdvanceTime: true })
  try {
    renderAt('/attempts/7')
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime })
    await user.click((await screen.findAllByRole('radio'))[0])
    await screen.findByText(/Saqlanmadi/)
    expect(button('Yakunlash').disabled).toBe(true)
    online = true
    await act(() => vi.advanceTimersByTimeAsync(3100))
    await waitFor(() => expect(button('Yakunlash').disabled).toBe(false))
    expect(screen.queryByText(/Saqlanmadi/)).toBeNull()
  } finally {
    vi.useRealTimers()
  }
})

test('saved answers are there after leaving and coming back', async () => {
  // The second GET never answers: only what the app remembers is on the screen.
  let gets = 0
  mockApi({
    'GET /attempts/7': () => (gets++ ? new Promise(() => {}) : ATTEMPT),
    'PUT /attempts/7/answers/1': {},
    'GET /attempts': { items: [{ ...ATTEMPT, total: 2, grade: null, created_at: '2026-12-11T10:00:00Z' }], total: 1, page: 1, size: 20 },
  })
  const { navigate } = renderAt('/attempts/7')
  await userEvent.click((await screen.findAllByRole('radio'))[1])
  await waitFor(() => expect(screen.getByRole('status').textContent).toBe(''))
  act(() => navigate('/history'))
  await userEvent.click(await screen.findByRole('link', { name: /Algebra/ }))
  await userEvent.click(await screen.findByRole('button', { name: 'Orqaga' }))
  expect(screen.getAllByRole<HTMLInputElement>('radio')[1].checked).toBe(true)
})

test('finishing says how many questions have no answer', async () => {
  mockApi({ 'GET /attempts/7': { ...ATTEMPT, answers: { 1: [11] } } })
  const confirm = vi.fn(() => false)
  vi.stubGlobal('confirm', confirm)
  renderAt('/attempts/7')
  await userEvent.click(await screen.findByRole('button', { name: 'Yakunlash' }))
  expect(confirm).toHaveBeenCalledWith(expect.stringContaining('1 ta savolga javob bermadingiz'))
})

test('a missing quiz has its own page', async () => {
  mockApi({ 'GET /quizzes/by-code/abcdefghij': new Fail(404, 'quiz_not_found') })
  renderAt('/q/abcdefghij')
  expect((await screen.findByRole('heading')).textContent).toBe('Test topilmadi')
})

test('the result shows the grade and mistakes and can be rated', async () => {
  const calls: Call[] = mockApi({ 'GET /attempts/7': RESULT, 'PUT /quizzes/5/rating': {} })
  renderAt('/attempts/7')
  expect((await screen.findByLabelText('Baho')).textContent).toBe('5')
  expect(screen.getByText('92% · 23/25')).toBeTruthy()
  expect(screen.getByText(/Birinchi/)).toBeTruthy()
  expect(screen.queryByText(/Ikkinchi/)).toBeNull() // answered right
  await userEvent.click(button('4 yulduz'))
  await waitFor(() => expect(button('4 yulduz').getAttribute('aria-pressed')).toBe('true'))
  expect(calls.find((c) => c.path === '/quizzes/5/rating')!.body).toEqual({ value: 4 })
})

test('an answer outlives a lost sign-in: it is sent after reopening the app', async () => {
  const denied = new Fail(401, 'unauthorized')
  mockApi({
    'GET /attempts/7': ATTEMPT, 'PUT /attempts/7/answers/1': denied,
    'POST /auth/refresh': denied,
  })
  const first = renderAt('/attempts/7')
  await userEvent.click((await screen.findAllByRole('radio'))[1])
  expect(await screen.findByText(/qayta oching/)).toBeTruthy()
  expect(screen.getAllByRole<HTMLInputElement>('radio')[1].checked).toBe(true)
  first.unmount()

  const calls = mockApi({ 'GET /attempts/7': ATTEMPT, 'PUT /attempts/7/answers/1': {} })
  const second = renderAt('/attempts/7')
  await waitFor(() =>
    expect(calls.find((c) => c.method === 'PUT')?.body).toEqual({ option_ids: [12] }),
  )
  await waitFor(() => expect(screen.getByRole('status').textContent).toBe(''))
  second.unmount()

  const later = mockApi({ 'GET /attempts/7': ATTEMPT })
  renderAt('/attempts/7')
  await screen.findByText('Birinchi')
  expect(later.some((c) => c.method === 'PUT')).toBe(false)
})

test('any question and the finish can be reached directly', async () => {
  mockApi({ 'GET /attempts/7': { ...ATTEMPT, answers: { 1: [11] } } })
  renderAt('/attempts/7')
  await screen.findByText('Ikkinchi')
  await userEvent.click(button('1-savol'))
  expect(screen.getByText('Birinchi')).toBeTruthy()
  expect(button('1-savol').classList).toContain('answered')
  expect(button('2-savol').classList).not.toContain('answered')
  expect(button('Yakunlash').disabled).toBe(false)
})

test('an answered quiz opens at its end', async () => {
  mockApi({ 'GET /attempts/7': { ...ATTEMPT, answers: { 1: [11], 2: [21] } } })
  renderAt('/attempts/7')
  expect(await screen.findByText('Ikkinchi')).toBeTruthy()
})
