import { render } from '@testing-library/react'
import { expect, test } from 'vitest'
import { formulaError } from './formula'
import { RichText } from './RichText'
import { samples } from './samples'

test('shows text and a formula', () => {
  const { container } = render(<RichText source="Hisoblang $\frac{1}{2}$ ni" />)
  expect(container.textContent).toContain('Hisoblang ')
  expect(container.querySelector('.ML__latex')).not.toBeNull()
})

test.each([
  '<img src=x onerror="alert(1)">',
  '$\\text{<img src=x onerror=alert(1)>}$',
  '$\\href{javascript:alert(1)}{x}$',
  '$\\htmlData{x=1}{y}$',
  '$\\class{a" onclick="alert(1)}{x}$',
  '$\\cssId{a" onclick="alert(1)}{x}$',
  '$\\style{background:url(javascript:alert(1))}{x}$',
])('creates nothing dangerous from %s', (source) => {
  const { container } = render(<RichText source={source} />)
  expect(container.querySelector('img,script,a,[onclick],[onerror]')).toBeNull()
  expect(container.querySelector('[style*="url"]')).toBeNull()
})

test('a formula cannot put its own class on the page', () => {
  const { container } = render(
    <RichText source={'$\\csname class\\endcsname{formula-editor}{x}$'} />,
  )
  expect(container.querySelector('.formula-editor')).toBeNull()
})

test.each(samples)('sample is valid: %s', (latex) => {
  expect(formulaError(latex)).toBeNull()
  const { container } = render(<RichText source={`$${latex}$`} />)
  expect(container.querySelector('.ML__latex')).not.toBeNull()
  expect(container.querySelector('.ML__error')).toBeNull()
})

test.each([
  ['', 'empty'],
  ['\\frac{1}{\\placeholder{}}', 'incomplete'],
  ['\\frac{1', 'invalid'],
  ['\\nosuchcommand', 'invalid'],
  ['x}', 'invalid'],
  ['x\\', 'invalid'],
  ['\\text{$x$}', 'invalid'],
  ['\\left\\{x\\right\\}', null],
  ['\\href{x}{y}', 'forbidden'],
  ['\\csname class\\endcsname{a}{x}', 'forbidden'],
])('formulaError(%s) is %s', (latex, error) => expect(formulaError(latex)).toBe(error))
