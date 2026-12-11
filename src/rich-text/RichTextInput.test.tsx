import { fireEvent, render, screen } from '@testing-library/react'
import { expect, test, vi } from 'vitest'
import { RichTextInput } from './RichTextInput'

vi.mock('./FormulaEditor', () => ({
  default: (props: { initial: string; onDone: (latex: string) => void }) => {
    if (props.initial === 'boom') throw new Error('chunk failed')
    return <button onClick={() => props.onDone('y^3')}>done:{props.initial}</button>
  },
}))

test('typing changes the value', () => {
  const onChange = vi.fn()
  render(<RichTextInput value="" onChange={onChange} label="Savol" />)
  const box = screen.getByRole('textbox')
  box.textContent = 'narxi 5$'
  fireEvent.input(box)
  expect(onChange).toHaveBeenLastCalledWith('narxi 5\\$')
})

test('adds a formula', async () => {
  const onChange = vi.fn()
  render(<RichTextInput value="a" onChange={onChange} label="Savol" />)
  fireEvent.click(screen.getByText('ƒx'))
  fireEvent.click(await screen.findByText('done:'))
  expect(onChange).toHaveBeenLastCalledWith('a$y^3$')
})

test('edits a formula on click', async () => {
  const onChange = vi.fn()
  const { container } = render(<RichTextInput value="a $x$ b" onChange={onChange} label="Savol" />)
  fireEvent.click(container.querySelector('[data-latex]')!)
  fireEvent.click(await screen.findByText('done:x'))
  expect(onChange).toHaveBeenLastCalledWith('a $y^3$ b')
})

test('keeps line breaks the browser adds as elements', () => {
  const onChange = vi.fn()
  render(<RichTextInput value="" onChange={onChange} label="Savol" />)
  const box = screen.getByRole('textbox')
  box.innerHTML = 'bir<div>ikki</div><div><br></div><div>uch</div>'
  fireEvent.input(box)
  expect(onChange).toHaveBeenLastCalledWith('bir\nikki\n\nuch')
})

test('the text stays when the editor cannot be loaded', async () => {
  vi.spyOn(console, 'error').mockImplementation(() => {})
  const onChange = vi.fn()
  const { container } = render(<RichTextInput value="matn $boom$" onChange={onChange} label="Savol" />)
  fireEvent.click(container.querySelector('[data-latex]')!)
  expect(await screen.findByRole('alert')).toBeTruthy()
  fireEvent.click(screen.getByText('Bekor qilish'))
  expect(screen.queryByRole('alert')).toBeNull()
  expect(screen.getByRole('textbox').textContent).toContain('matn')
})
