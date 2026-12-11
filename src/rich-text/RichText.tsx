import 'mathlive/fonts.css'
import 'mathlive/static.css'
import { formulaHtml } from './formula'
import { parse } from './parse'
import './rich-text.css'

export function RichText({ source }: { source: string }) {
  return (
    <span className="rich-text">
      {parse(source).map((part, index) =>
        part.type === 'text' ? part.value : <Formula key={index} latex={part.value} />,
      )}
    </span>
  )
}

function Formula({ latex }: { latex: string }) {
  const html = formulaHtml(latex)
  if (html === null) return <code>{latex}</code>
  return <span className="formula" dangerouslySetInnerHTML={{ __html: html }} />
}
