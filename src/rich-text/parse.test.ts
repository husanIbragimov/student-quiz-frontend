import { expect, test } from 'vitest'
import { parse, serialize } from './parse'

const t = (value: string) => ({ type: 'text' as const, value })
const f = (value: string) => ({ type: 'formula' as const, value })

test.each([
  ['salom', [t('salom')]],
  ['a $x^2$ b', [t('a '), f('x^2'), t(' b')]],
  ['narxi 5$', [t('narxi 5$')]],
  ['5$ va 10$', [t('5$ va 10$')]],
  ['$5 va $10', [t('$5 va $10')]],
  ['5\\$ va $x$', [t('5$ va '), f('x')]],
  ['$x$$y$', [f('x'), f('y')]],
  ['$\\$5$', [f('\\$5')]],
  ['bir\nikki', [t('bir\nikki')]],
  ['$$', [t('$$')]],
  ['', []],
])('parse %s', (source, parts) => expect(parse(source)).toEqual(parts))

test.each([
  [[t('5$ $'), f('x')]],
  [[t('a\\$b')]],
  [[f('x'), t(' va '), f('\\frac{1}{2}')]],
])('serialize and parse give the same parts', (parts) =>
  expect(parse(serialize(parts))).toEqual(parts),
)

test('a backslash before a formula does not break it', () => {
  expect(parse(serialize([t('a\\'), f('x')])).at(-1)).toEqual(f('x'))
})
