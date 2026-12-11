import { useQuery } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import Markdown from 'react-markdown'
import { useParams } from 'react-router'
import remarkGfm from 'remark-gfm'
import { api } from '../api/client'
import type { ContentKind, ContentPage } from '../api/types'
import { Async } from '../components/ui'

export function Content() {
  const { t, i18n } = useTranslation()
  const { kind = 'guide' } = useParams() as { kind?: ContentKind }
  const pages = useQuery({
    queryKey: ['content', kind, i18n.language],
    queryFn: () => api<ContentPage[]>('GET', `/content/${kind}`),
  })
  return (
    <Async query={pages}>
      {(items) => (
        <>
          <h1>{t(`profile.${kind}`)}</h1>
          {items.map((page) =>
            kind === 'guide' ? (
              <details key={page.id} className="card">
                <summary>{page.title}</summary>
                <Text source={page.body} />
              </details>
            ) : (
              <article key={page.id}>
                <Text source={page.body} />
              </article>
            ),
          )}
        </>
      )}
    </Async>
  )
}

/** Markdown; HTML inside it stays text. */
function Text({ source }: { source: string }) {
  return (
    <div className="markdown">
      <Markdown remarkPlugins={[remarkGfm]}>{source}</Markdown>
    </div>
  )
}
