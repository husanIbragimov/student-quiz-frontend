import type { VirtualKeyboardKeycap, VirtualKeyboardLayout } from 'mathlive'

type Key = string | Partial<VirtualKeyboardKeycap>

const LEFT: Key = { label: '←', command: ['performWithFeedback', 'moveToPreviousChar'], class: 'action', width: 1.5 }
const RIGHT: Key = { label: '→', command: ['performWithFeedback', 'moveToNextChar'], class: 'action', width: 1.5 }
const DELETE: Key = { label: '⌫', command: ['performWithFeedback', 'deleteBackward'], class: 'action', width: 2 }
const SPACE: Key = { label: ' ', insert: '\\;', width: 5 }

const DIGITS: Key[] = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0']

/** A key that shows `latex` and inserts `insert`: #0 is the selection, #? an empty place. */
const key = (latex: string, insert: string): Key => ({ latex, insert })

/** Tall formulas need smaller labels to fit on a key. */
const tall = (latex: string, insert: string): Key => ({ latex, insert, class: 'small' })

const element = (symbol: string): Key => key(`\\mathrm{${symbol}}`, `\\mathrm{${symbol}}`)

const FRACTION = tall('\\frac{a}{b}', '\\frac{#0}{#?}')
const ROOT = key('\\sqrt{x}', '\\sqrt{#0}')
const POWER = key('x^n', '#@^{#?}')
const INDEX = key('x_n', '#@_{#?}')

const BOTTOM: Key[] = [LEFT, RIGHT, SPACE, DELETE]

// Labels are translation keys.
// Like a phone keyboard: every layout has five rows, every row is ten keys wide.
export const keyboards: (VirtualKeyboardLayout | 'alphabetic' | 'greek')[] = [
  {
    label: 'keyboard.algebra',
    rows: [
      DIGITS,
      ['+', '-', '\\times', '\\div', '=', '(', ')', ',', 'x', 'y'],
      [
        FRACTION,
        ROOT,
        tall('\\sqrt[n]{x}', '\\sqrt[#?]{#0}'),
        POWER,
        INDEX,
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
        tall('\\log_a', '\\log_{#?}'),
        tall('\\begin{cases}x\\\\y\\end{cases}', '\\begin{cases}#?\\\\#?\\end{cases}'),
        'a',
        'b',
        'n',
        '\\%',
      ],
      BOTTOM,
    ],
  },
  {
    label: 'keyboard.analysis',
    rows: [
      [
        tall('\\int', '\\int #?\\,dx'),
        tall('\\int_a^b', '\\int_{#?}^{#?}#?\\,dx'),
        tall('\\iint', '\\iint_{#?}#?\\,dx\\,dy'),
        tall('\\oint', '\\oint_{#?}#?'),
        tall('\\sum', '\\sum_{#?}^{#?}'),
        tall('\\prod', '\\prod_{#?}^{#?}'),
        key('\\lim', '\\lim_{#?\\to #?}'),
        '\\infty',
        '\\to',
        '\\pi',
      ],
      [
        key("f'", "f'\\left(x\\right)"),
        tall('\\frac{d}{dx}', '\\frac{d#?}{d#?}'),
        tall('\\frac{\\partial}{\\partial x}', '\\frac{\\partial #?}{\\partial #?}'),
        '\\partial',
        '\\nabla',
        '\\sin',
        '\\cos',
        key('\\tg', '\\operatorname{tg}'),
        key('\\ctg', '\\operatorname{ctg}'),
        '\\ln',
      ],
      [
        tall('2{\\times}2', '\\begin{pmatrix}#?&#?\\\\#?&#?\\end{pmatrix}'),
        tall('3{\\times}3', '\\begin{pmatrix}#?&#?&#?\\\\#?&#?&#?\\\\#?&#?&#?\\end{pmatrix}'),
        key('|A|', '\\begin{vmatrix}#?&#?\\\\#?&#?\\end{vmatrix}'),
        '\\forall',
        '\\exists',
        '\\in',
        '\\notin',
        '\\cup',
        '\\cap',
        '\\emptyset',
      ],
      ['x', 'y', 'n', 'e', '+', '-', '=', '(', ')', POWER],
      BOTTOM,
    ],
  },
  {
    label: 'keyboard.geometry',
    rows: [
      ['A', 'B', 'C', 'D', 'a', 'b', 'c', 'h', 'r', 'S'],
      ['\\angle', '\\triangle', '\\perp', '\\parallel', '\\sim', '\\cong', key('x^\\circ', '#@^{\\circ}'), '\\square', '\\odot', '\\pi'],
      [
        key('\\vec{a}', '\\vec{#0}'),
        tall('\\overrightarrow{AB}', '\\overrightarrow{#0}'),
        tall('\\overline{AB}', '\\overline{#0}'),
        tall('\\widehat{AB}', '\\widehat{#0}'),
        '\\alpha',
        '\\beta',
        '\\gamma',
        '\\varphi',
        '\\sin',
        '\\cos',
      ],
      [FRACTION, ROOT, POWER, INDEX, '+', '-', '=', '\\cdot', '(', ')'],
      BOTTOM,
    ],
  },
  {
    label: 'keyboard.chemistry',
    rows: [
      ['H', 'C', 'N', 'O', 'S', 'P', 'F', 'K', 'I', 'B'].map(element),
      ['Na', 'Ca', 'Mg', 'Al', 'Fe', 'Cu', 'Zn', 'Ag', 'Cl', 'Br'].map(element),
      DIGITS,
      [
        INDEX,
        key('x^{+}', '#@^{#?+}'),
        key('x^{-}', '#@^{#?-}'),
        '+',
        '\\rightarrow',
        '\\rightleftharpoons',
        '\\uparrow',
        '\\downarrow',
        '(',
        ')',
      ],
      [LEFT, RIGHT, tall('\\xrightarrow{t}', '\\xrightarrow{#?}'), '\\Delta', '\\cdot', { ...SPACE, width: 2 }, DELETE],
    ],
  },
  'alphabetic',
  'greek',
]
