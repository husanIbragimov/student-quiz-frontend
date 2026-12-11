import { useState } from 'react'
import { RichText } from '../rich-text/RichText'
import { RichTextInput } from '../rich-text/RichTextInput'
import { samples } from '../rich-text/samples'

/** Temporary page for trying the editor on real phones. */
export function FormulaDemo() {
  const [value, setValue] = useState('')
  return (
    <main style={{ padding: 16, maxWidth: 600, margin: 'auto' }}>
      <h1>Formula sinovi</h1>
      <RichTextInput value={value} onChange={setValue} label="Savol" />
      <h2>Saqlangan ko‘rinishi</h2>
      <RichText source={value} />
      <pre style={{ whiteSpace: 'pre-wrap' }}>{value}</pre>
      <h2>Namunalar</h2>
      <ol>
        {samples.map((latex) => (
          <li key={latex}>
            <RichText source={`$${latex}$`} />
          </li>
        ))}
      </ol>
    </main>
  )
}
