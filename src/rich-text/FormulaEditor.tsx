import { initVirtualKeyboardInCurrentBrowsingContext, MathfieldElement } from 'mathlive'
import { useEffect, useRef, useState } from 'react'
import { formulaError, formulaHtml } from './formula'
import './keyboard.css'
import { keyboards } from './keyboards'

// Fonts come from fonts.css; key sounds are not needed.
MathfieldElement.fontsDirectory = null
MathfieldElement.soundsDirectory = null
// Telegram Web runs us in an iframe, where MathLive would look for a keyboard in Telegram's page.
initVirtualKeyboardInCurrentBrowsingContext()

type Props = { initial: string; onDone: (latex: string) => void; onCancel: () => void }

export default function FormulaEditor({ initial, onDone, onCancel }: Props) {
  const holder = useRef<HTMLDivElement>(null)
  const [latex, setLatex] = useState(initial)
  const [mode, setMode] = useState<'visual' | 'latex'>('visual')

  useEffect(() => {
    if (mode !== 'visual') return
    const field = new MathfieldElement()
    field.mathVirtualKeyboardPolicy = 'manual'
    field.value = latex
    field.addEventListener('input', () => setLatex(field.value))
    holder.current!.replaceChildren(field)

    const keyboard = window.mathVirtualKeyboard
    keyboard.layouts = keyboards
    keyboard.editToolbar = 'none' // no room for it on a phone
    field.focus()
    keyboard.show({ animate: true })

    // Keys type nowhere while the field has no focus, so it always takes the focus back:
    // after a tap beside it, and after coming back to the app.
    const keepFocus = () => {
      if (field.isConnected && document.hasFocus() && !field.hasFocus()) field.focus()
    }
    const keepFocusSoon = () => setTimeout(keepFocus)
    field.addEventListener('blur', keepFocusSoon)
    window.addEventListener('focus', keepFocusSoon)
    const firstTry = setTimeout(keepFocus, 300) // the keyboard's animation may steal it
    return () => {
      clearTimeout(firstTry)
      window.removeEventListener('focus', keepFocusSoon)
      keyboard.hide({ animate: true })
      field.remove()
    }
    // Only switching the mode rebuilds the field; `latex` is its starting value.
    // oxlint-disable-next-line exhaustive-deps
  }, [mode])

  const error = formulaError(latex)

  return (
    <div className="formula-editor" role="dialog" aria-modal="true" aria-label="Formula">
      <header>
        <button type="button" onClick={onCancel}>
          Bekor qilish
        </button>
        <button type="button" onClick={() => setMode(mode === 'visual' ? 'latex' : 'visual')}>
          {mode === 'visual' ? 'LaTeX' : 'Klaviatura'}
        </button>
        <button type="button" disabled={error !== null} onClick={() => onDone(latex.trim())}>
          Tayyor
        </button>
      </header>
      {mode === 'visual' ? (
        <div ref={holder} />
      ) : (
        <>
          <textarea
            aria-label="LaTeX"
            value={latex}
            autoFocus
            rows={4}
            spellCheck={false}
            autoCapitalize="off"
            onChange={(event) => setLatex(event.target.value)}
          />
          <div className="formula" dangerouslySetInnerHTML={{ __html: formulaHtml(latex) ?? '' }} />
        </>
      )}
      {error === 'incomplete' && <p>Bo‘sh joylarni to‘ldiring</p>}
      {(error === 'invalid' || error === 'forbidden') && <p>Formulada xato bor</p>}
    </div>
  )
}
