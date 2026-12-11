import { lazy, Suspense, useEffect, useRef, useState, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { Broken, ErrorBoundary } from '../components/ErrorBoundary'
import { Loading } from '../components/ui'
import { useBack } from '../telegram/back'
import 'mathlive/fonts.css'
import 'mathlive/static.css'
import { domToParts, formulaNode, partsToNodes } from './dom'
import { parse, serialize } from './parse'
import './rich-text.css'

// MathLive is big: it is loaded apart, when there is something to write in.
const loadEditor = () => import('./FormulaEditor')
const FormulaEditor = lazy(loadEditor)

type Props = { value: string; onChange: (value: string) => void; label: string }

export function RichTextInput({ value, onChange, label }: Props) {
  const { t } = useTranslation()
  const box = useRef<HTMLDivElement>(null)
  const shown = useRef<string | null>(null) // what the box holds now
  const caret = useRef<Range | null>(null)
  // The formula being edited: a chip in the text, or null for a new one.
  const [editing, setEditing] = useState<{ chip: HTMLElement | null } | null>(null)

  useEffect(() => {
    if (value === shown.current) return // our own change: touching the DOM would move the caret
    box.current!.replaceChildren(...partsToNodes(parse(value)))
    shown.current = value
    caret.current = null
  }, [value])

  useEffect(() => {
    loadEditor().catch(() => {}) // in advance; a failure shows when the editor opens
  }, [])

  function emit() {
    shown.current = serialize(domToParts(box.current!))
    onChange(shown.current)
  }

  function rememberCaret() {
    const selection = window.getSelection()
    if (selection?.rangeCount && box.current!.contains(selection.anchorNode)) {
      caret.current = selection.getRangeAt(0).cloneRange()
    }
  }

  function saveFormula(latex: string) {
    const node = formulaNode(latex)
    if (editing?.chip) {
      editing.chip.replaceWith(node)
    } else if (caret.current) {
      caret.current.deleteContents()
      caret.current.insertNode(node)
    } else {
      box.current!.append(node)
    }
    setEditing(null)
    emit()

    box.current!.focus()
    const after = document.createRange()
    after.setStartAfter(node)
    const selection = window.getSelection()
    selection?.removeAllRanges()
    selection?.addRange(after)
  }

  return (
    <div className="rich-text-input">
      <div
        ref={box}
        className="rich-text-box"
        role="textbox"
        aria-label={label}
        aria-multiline="true"
        contentEditable
        suppressContentEditableWarning
        onInput={emit}
        onBlur={rememberCaret}
        onClick={(event) => {
          const chip = (event.target as HTMLElement).closest<HTMLElement>('[data-latex]')
          if (chip) setEditing({ chip })
        }}
        onPaste={(event) => {
          event.preventDefault() // plain text only
          document.execCommand('insertText', false, event.clipboardData.getData('text/plain'))
        }}
      />
      <button
        type="button"
        className="formula-button"
        aria-label={t('formula.insert')}
        onMouseDown={(event) => event.preventDefault()} // keeps the caret in the text
        onClick={() => {
          rememberCaret()
          setEditing({ chip: null })
        }}
      >
        ƒx
      </button>
      {editing && (
        <EditorLayer onCancel={() => setEditing(null)}>
          <FormulaEditor
            initial={editing.chip?.dataset.latex ?? ''}
            onDone={saveFormula}
            onCancel={() => setEditing(null)}
          />
        </EditorLayer>
      )}
    </div>
  )
}

function EditorLayer({ onCancel, children }: { onCancel: () => void; children: ReactNode }) {
  const { t } = useTranslation()
  useBack(onCancel)

  const layer = (content: ReactNode) => (
    <div className="formula-editor">
      <header>
        <button type="button" onClick={onCancel}>
          {t('common.cancel')}
        </button>
      </header>
      {content}
    </div>
  )
  return (
    <ErrorBoundary fallback={layer(<Broken />)}>
      <Suspense fallback={layer(<Loading />)}>{children}</Suspense>
    </ErrorBoundary>
  )
}
