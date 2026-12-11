import type { VirtualKeyboardKeycap, VirtualKeyboardLayout } from 'mathlive'

type Key = string | Partial<VirtualKeyboardKeycap>

const DELETE: Key = { label: '⌫', command: ['performWithFeedback', 'deleteBackward'], class: 'action', width: 1.5 }
const LEFT: Key = { label: '←', command: ['performWithFeedback', 'moveToPreviousChar'], class: 'action' }
const RIGHT: Key = { label: '→', command: ['performWithFeedback', 'moveToNextChar'], class: 'action' }

const DIGITS: Key[] = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0']

/** A key that shows `latex` and inserts `insert`: #0 is the selection, #? an empty place. */
const key = (latex: string, insert: string): Key => ({ latex, insert })

export const keyboards: (VirtualKeyboardLayout | 'alphabetic' | 'greek')[] = [
  {
    label: 'Algebra',
    rows: [
      DIGITS,
      ['+', '-', '\\times', '\\div', '=', '(', ')', ',', 'x', 'y'],
      [
        key('\\frac{a}{b}', '\\frac{#0}{#?}'),
        key('\\sqrt{x}', '\\sqrt{#0}'),
        key('\\sqrt[n]{x}', '\\sqrt[#?]{#0}'),
        key('x^n', '#@^{#?}'),
        key('x_n', '#@_{#?}'),
        key('|x|', '\\left|#0\\right|'),
        '<',
        '>',
        '\\le',
        '\\ge',
      ],
      [
        '\\pm',
        '\\ne',
        '\\approx',
        '\\cdot',
        key('\\log_a', '\\log_{#?}'),
        key('\\{_y^x', '\\begin{cases}#?\\\\#?\\end{cases}'),
        LEFT,
        RIGHT,
        DELETE,
      ],
    ],
  },
  {
    label: 'Analiz',
    rows: [
      [
        key('\\int', '\\int #?\\,dx'),
        key('\\int_a^b', '\\int_{#?}^{#?}#?\\,dx'),
        key('\\iint', '\\iint_{#?}#?\\,dx\\,dy'),
        key('\\oint', '\\oint_{#?}#?'),
        key('\\sum', '\\sum_{#?}^{#?}'),
        key('\\prod', '\\prod_{#?}^{#?}'),
        key('\\lim', '\\lim_{#?\\to #?}'),
        '\\infty',
      ],
      [
        key("f'", "f'\\left(x\\right)"),
        key('\\frac{d}{dx}', '\\frac{d#?}{d#?}'),
        key('\\frac{\\partial}{\\partial x}', '\\frac{\\partial #?}{\\partial #?}'),
        '\\partial',
        '\\nabla',
        '\\to',
        'e',
        '\\pi',
      ],
      [
        '\\sin',
        '\\cos',
        key('\\tg', '\\operatorname{tg}'),
        key('\\ctg', '\\operatorname{ctg}'),
        '\\ln',
        '\\in',
        '\\cup',
        '\\cap',
      ],
      [
        key('\\begin{pmatrix}a&b\\\\c&d\\end{pmatrix}', '\\begin{pmatrix}#?&#?\\\\#?&#?\\end{pmatrix}'),
        key('3{\\times}3', '\\begin{pmatrix}#?&#?&#?\\\\#?&#?&#?\\\\#?&#?&#?\\end{pmatrix}'),
        key('|A|', '\\begin{vmatrix}#?&#?\\\\#?&#?\\end{vmatrix}'),
        '\\forall',
        '\\exists',
        LEFT,
        RIGHT,
        DELETE,
      ],
    ],
  },
  {
    label: 'Geometriya',
    rows: [
      ['A', 'B', 'C', 'D', 'a', 'b', 'c', 'h', 'r', 'S'],
      ['\\angle', '\\triangle', '\\perp', '\\parallel', '\\sim', '\\cong', key('x^\\circ', '#@^{\\circ}'), '\\square'],
      [
        key('\\vec{a}', '\\vec{#0}'),
        key('\\overrightarrow{AB}', '\\overrightarrow{#0}'),
        key('\\overline{AB}', '\\overline{#0}'),
        key('\\widehat{AB}', '\\widehat{#0}'),
        '\\alpha',
        '\\beta',
        '\\gamma',
        '\\varphi',
        '\\pi',
      ],
      [key('\\frac{a}{b}', '\\frac{#0}{#?}'), key('\\sqrt{x}', '\\sqrt{#0}'), key('x^n', '#@^{#?}'), '=', '\\cdot', LEFT, RIGHT, DELETE],
    ],
  },
  {
    label: 'Kimyo',
    rows: [
      ['H', 'C', 'N', 'O', 'S', 'P', 'F', 'K', 'I', 'B'].map((e) => key(`\\mathrm{${e}}`, `\\mathrm{${e}}`)),
      ['Na', 'Ca', 'Mg', 'Al', 'Fe', 'Cu', 'Zn', 'Ag', 'Cl', 'Br'].map((e) =>
        key(`\\mathrm{${e}}`, `\\mathrm{${e}}`),
      ),
      DIGITS,
      [
        key('x_n', '#@_{#?}'),
        key('x^{+}', '#@^{#?+}'),
        key('x^{-}', '#@^{#?-}'),
        '+',
        '\\rightarrow',
        '\\rightleftharpoons',
        key('\\xrightarrow{t}', '\\xrightarrow{#?}'),
        '\\uparrow',
        '\\downarrow',
      ],
      ['(', ')', '\\cdot', '\\Delta', LEFT, RIGHT, DELETE],
    ],
  },
  'alphabetic',
  'greek',
]
