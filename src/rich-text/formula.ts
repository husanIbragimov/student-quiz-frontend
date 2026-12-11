import { convertLatexToMarkup, validateLatex } from 'mathlive/ssr'

// They put links, attributes or CSS into the page.
const FORBIDDEN = /\\(href|url|html\w*|class|cssId|csname|style|includegraphics)(?![a-zA-Z])/

export type FormulaError = 'empty' | 'incomplete' | 'forbidden' | 'invalid'

export function formulaError(latex: string): FormulaError | null {
  if (!latex.trim()) return 'empty'
  if (FORBIDDEN.test(latex)) return 'forbidden'
  if (latex.includes('\\placeholder')) return 'incomplete'
  return isWellFormed(latex) && validateLatex(latex).length === 0 ? null : 'invalid'
}

/** MathLive forgives these, but they break the formula or the $...$ around it. */
function isWellFormed(latex: string): boolean {
  const bare = latex.replace(/\\[\s\S]/g, '') // without commands and escaped characters
  if (/[$\\]/.test(bare)) return false
  let depth = 0
  for (const char of bare) {
    if (char === '{') depth += 1
    if (char === '}') depth -= 1
    if (depth < 0) return false
  }
  return depth === 0
}

/** HTML of a formula, or null when it must be shown as plain text. */
export function formulaHtml(latex: string): string | null {
  if (FORBIDDEN.test(latex)) return null
  try {
    return convertLatexToMarkup(latex)
  } catch {
    return null
  }
}
