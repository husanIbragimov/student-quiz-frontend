import { formulaHtml } from './formula'
import { appendText, type Part } from './parse'

export function formulaNode(latex: string): HTMLElement {
  const node = document.createElement('span')
  node.className = 'formula formula-chip'
  node.contentEditable = 'false'
  node.dataset.latex = latex
  const html = formulaHtml(latex)
  if (html === null) node.textContent = latex
  else node.innerHTML = html
  return node
}

export function partsToNodes(parts: Part[]): Node[] {
  return parts.map(({ type, value }) =>
    type === 'text' ? document.createTextNode(value) : formulaNode(value),
  )
}

/** Reads an editable element back. Browsers add <div> and <br> for new lines. */
export function domToParts(root: Node): Part[] {
  const parts: Part[] = []
  const walk = (parent: Node) => {
    for (const node of parent.childNodes) {
      if (node instanceof Text) {
        appendText(parts, node.data.replaceAll(' ', ' '))
      } else if (node instanceof HTMLElement) {
        if (node.dataset.latex !== undefined) {
          parts.push({ type: 'formula', value: node.dataset.latex })
        } else if (node.tagName === 'BR') {
          if (node.nextSibling) appendText(parts, '\n') // the last <br> only holds the line open
        } else {
          if (/^(DIV|P)$/.test(node.tagName) && node.previousSibling) appendText(parts, '\n')
          walk(node)
        }
      }
    }
  }
  walk(root)
  return parts
}
