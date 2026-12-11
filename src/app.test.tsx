import { render, screen } from '@testing-library/react'
import { expect, test } from 'vitest'
import App from './App'
import en from './i18n/en.json'
import ru from './i18n/ru.json'
import uz from './i18n/uz.json'
import { startRoute } from './telegram/startParam'

test.each([
  ['t_abcdefghij_12345678', '/q/abcdefghij'],
  ['t_abcdefghij', '/q/abcdefghij'],
  ['r_12345678', '/'],
  ['xx', '/'],
  [undefined, '/'],
])('start parameter %s opens %s', (param, route) => {
  expect(startRoute(param)).toBe(route)
})

test('outside Telegram it says where to open the app', () => {
  render(<App />)
  expect(screen.getByRole('heading').textContent).toBe('Telegramda oching')
})

test('every language has the same texts', () => {
  const keys = (texts: object) =>
    Object.entries(texts).flatMap(([group, items]) => Object.keys(items).map((k) => `${group}.${k}`))
  expect(keys(ru)).toEqual(keys(uz))
  expect(keys(en)).toEqual(keys(uz))
})
