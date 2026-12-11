import { validateLatex } from 'mathlive/ssr'
import { expect, test } from 'vitest'
import { keyboards } from './keyboards'

const layouts = keyboards.filter((layout) => typeof layout !== 'string')
const rowsOf = (layout: (typeof layouts)[number]) => ('rows' in layout ? layout.rows : [])

test.each(layouts.map((layout) => [layout.label, layout] as const))(
  '%s has five rows, each ten keys wide',
  (_, layout) => {
    const rows = rowsOf(layout)
    expect(rows).toHaveLength(5)
    for (const row of rows) {
      const widths = row.map((key) => (typeof key === 'string' ? 1 : (key.width ?? 1)))
      expect(widths.reduce<number>((sum, width) => sum + width, 0)).toBe(10)
    }
  },
)

test('the space bar inserts a space', () => {
  const spaces = layouts.flatMap(rowsOf).flat().filter((key) => typeof key !== 'string' && key.label === ' ')
  expect(spaces).toHaveLength(layouts.length)
  for (const key of spaces) expect(key).toHaveProperty('insert', '\\;')
})

test('every key inserts valid LaTeX', () => {
  for (const key of layouts.flatMap(rowsOf).flat()) {
    if (typeof key !== 'string' && key.command) continue
    const latex = typeof key === 'string' ? key : (key.insert ?? key.latex ?? '')
    const filled = latex.replace(/#[@?0]/g, 'a')
    expect(validateLatex(filled), filled).toEqual([])
    if (typeof key !== 'string' && key.latex) expect(validateLatex(key.latex), key.latex).toEqual([])
  }
})
