import { act, fireEvent, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, test, vi } from 'vitest'
import { Fail, mockApi, mockTelegram, page, renderAt } from '../test/helpers'

vi.mock('../rich-text/FormulaEditor', () => ({ default: () => <p>muharrir</p> }))

const option = (id: number, text: string, is_correct = false) => ({
  id, text, is_correct, image_id: null, image: null,
})
const QUIZ = {
  id: 5, code: 'abcdefghij', title: 'Algebra', description: '', category_id: null,
  visibility: 'link', status: 'draft', is_hidden: false, question_count: 1,
  share_url: 'https://t.me/bot?startapp=t_abcdefghij_12345678',
  questions: [
    { id: 9, text: 'Savol bir', image_id: null, image: null, problems: [],
      options: [option(1, 'A', true), option(2, 'B')] },
  ],
}

test('a question has at most 10 options and may have several right ones', async () => {
  const calls = mockApi({
    'GET /quizzes/5': QUIZ, 'GET /quizzes/my': page([]), 'POST /quizzes/5/questions': {},
  })
  renderAt('/quizzes/5/questions/new')
  const add = await screen.findByRole<HTMLButtonElement>('button', { name: /Variant qo‘shish/ })
  for (let i = 0; i < 8; i++) await userEvent.click(add)
  expect(add.disabled).toBe(true)
  const boxes = screen.getAllByRole('checkbox')
  expect(boxes).toHaveLength(10)
  await userEvent.click(boxes[0])
  await userEvent.click(boxes[3])
  await userEvent.click(screen.getByRole('button', { name: 'Saqlash' }))
  await screen.findByRole('heading', { name: 'Algebra' })
  const { body } = calls.find((c) => c.method === 'POST' && c.path.endsWith('/questions'))!
  const right = (body as typeof QUIZ.questions[0]).options.map((o) => o.is_correct)
  expect(right.flatMap((ok, i) => (ok ? [i] : []))).toEqual([0, 3])
})

test('the text stays when saving fails', async () => {
  mockApi({ 'GET /quizzes/5': QUIZ, 'PUT /questions/9': new Fail(503, 'service_unavailable') })
  renderAt('/quizzes/5/questions/9')
  const box = (await screen.findAllByRole('textbox'))[0]
  box.textContent = 'Yangi matn'
  fireEvent.input(box)
  await userEvent.click(screen.getByRole('button', { name: 'Saqlash' }))
  expect((await screen.findByRole('alert')).textContent).toContain('Xizmat vaqtincha ishlamayapti')
  expect(screen.getAllByRole('textbox')[0].textContent).toBe('Yangi matn')
})

test('says what stops a quiz from being published', async () => {
  const questions = [{ ...QUIZ.questions[0], problems: ['no_correct_option'] }]
  mockApi({ 'GET /quizzes/5': { ...QUIZ, questions } })
  renderAt('/quizzes/5')
  expect(await screen.findByText(/to‘g‘ri javob belgilanmagan/)).toBeTruthy()
  expect(screen.getByRole<HTMLButtonElement>('button', { name: 'Chop etish' }).disabled).toBe(true)
})

test('a quiz is deleted only after a confirmation', async () => {
  const calls = mockApi({ 'GET /quizzes/5': QUIZ })
  vi.stubGlobal('confirm', () => false)
  renderAt('/quizzes/5')
  await userEvent.click(await screen.findByRole('button', { name: 'Testni o‘chirish' }))
  expect(calls.some((c) => c.method === 'DELETE')).toBe(false)
})

const type = (text: string) => {
  const box = screen.getAllByRole('textbox')[0]
  box.textContent = text
  fireEvent.input(box)
}

test('a question is still there after the app was closed, until it is saved', async () => {
  mockApi({
    'GET /quizzes/5': QUIZ, 'GET /quizzes/my': page([]), 'POST /quizzes/5/questions': {},
  })
  const first = renderAt('/quizzes/5/questions/new')
  await screen.findByText('Variantlar')
  type('Uzun savol')
  first.unmount()

  const second = renderAt('/quizzes/5/questions/new')
  await screen.findByText('Variantlar')
  expect(screen.getAllByRole('textbox')[0].textContent).toBe('Uzun savol')
  await userEvent.click(screen.getByRole('button', { name: 'Saqlash' }))
  await screen.findByRole('heading', { name: 'Algebra' })
  second.unmount()

  renderAt('/quizzes/5/questions/new')
  await screen.findByText('Variantlar')
  expect(screen.getAllByRole('textbox')[0].textContent).toBe('')
})

test('a restored question can be thrown away', async () => {
  mockApi({ 'GET /quizzes/5': QUIZ })
  const first = renderAt('/quizzes/5/questions/9')
  await screen.findByText('Variantlar')
  type('Boshqa matn')
  first.unmount()
  renderAt('/quizzes/5/questions/9')
  await userEvent.click(await screen.findByRole('button', { name: 'Tashlab yuborish' }))
  expect(screen.getAllByRole('textbox')[0].textContent).toBe('Savol bir')
})

test('closing the app asks first while there are unsaved changes', async () => {
  const { closing } = mockTelegram()
  mockApi({ 'GET /quizzes/5': QUIZ })
  renderAt('/quizzes/5/questions/new')
  await screen.findByText('Variantlar')
  expect(closing.confirm).toBe(false)
  type('x')
  await waitFor(() => expect(closing.confirm).toBe(true))
})

test('back closes the formula editor, not the question', async () => {
  const { back } = mockTelegram()
  mockApi({ 'GET /quizzes/5': QUIZ })
  renderAt('/quizzes/5/questions/new')
  await screen.findByText('Variantlar')
  fireEvent.click(screen.getAllByLabelText('Formula qo‘shish')[0])
  await screen.findByText('muharrir')
  act(back)
  await waitFor(() => expect(screen.queryByText('muharrir')).toBeNull())
  expect(screen.getByText('Variantlar')).toBeTruthy()
})

test('settings are saved before publishing', async () => {
  const calls = mockApi({
    'GET /quizzes/5': QUIZ, 'PATCH /quizzes/5': QUIZ, 'POST /quizzes/5/publish': QUIZ,
  })
  renderAt('/quizzes/5')
  await userEvent.click(await screen.findByRole('radio', { name: 'Hammaga ochiq' }))
  await userEvent.click(screen.getByRole('button', { name: 'Chop etish' }))
  await waitFor(() => expect(calls.some((c) => c.path.endsWith('/publish'))).toBe(true))
  const changes = calls.filter((c) => c.method !== 'GET' && c.path.startsWith('/quizzes'))
  expect(changes.map((c) => c.method)).toEqual(['PATCH', 'POST'])
  expect(changes[0].body).toMatchObject({ visibility: 'public' })
})

test('settings are saved when leaving for a question', async () => {
  const calls = mockApi({ 'GET /quizzes/5': QUIZ, 'PATCH /quizzes/5': QUIZ })
  renderAt('/quizzes/5')
  const title = await screen.findByLabelText('Test nomi')
  fireEvent.change(title, { target: { value: 'Yangi nom' } })
  await userEvent.click(screen.getByRole('link', { name: /Savol qo‘shish/ }))
  await waitFor(() =>
    expect(calls.find((c) => c.method === 'PATCH')?.body).toMatchObject({ title: 'Yangi nom' }),
  )
})
