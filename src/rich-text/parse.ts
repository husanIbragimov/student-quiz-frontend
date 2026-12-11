/** Rich text is a plain string: formulas are LaTeX inside $...$, a real dollar is \$. */
export type Part = { type: 'text' | 'formula'; value: string }

// Like Pandoc: no space after the opening $ and before the closing one, so prices stay text.
// The closing space is checked apart: old iPhones do not know (?<=...) and would not start at all.
const FORMULA = /\$(?=\S)((?:\\[\s\S]|[^$\\])+)\$/y

export function appendText(parts: Part[], value: string): void {
  if (!value) return
  const last = parts.at(-1)
  if (last?.type === 'text') last.value += value
  else parts.push({ type: 'text', value })
}

export function parse(source: string): Part[] {
  const parts: Part[] = []
  let i = 0
  while (i < source.length) {
    if (source.startsWith('\\$', i)) {
      appendText(parts, '$')
      i += 2
      continue
    }
    FORMULA.lastIndex = i
    const formula = FORMULA.exec(source)
    if (formula && !/\s$/.test(formula[1])) {
      parts.push({ type: 'formula', value: formula[1] })
      i = FORMULA.lastIndex
    } else {
      appendText(parts, source[i])
      i += 1
    }
  }
  return parts
}

export function serialize(parts: Part[]): string {
  let result = ''
  for (const { type, value } of parts) {
    if (type === 'text') result += value.replaceAll('$', '\\$')
    // A backslash right before the formula would turn its dollar into text.
    else result += `${result.endsWith('\\') ? ' ' : ''}$${value.trim()}$`
  }
  return result
}
