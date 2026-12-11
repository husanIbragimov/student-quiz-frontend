import { useEffect, useRef, useState, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { errorText } from '../i18n'
import { confirmClosing } from '../telegram/telegram'

export function Loading() {
  const { t } = useTranslation()
  return (
    <p className="center muted" role="status">
      {t('common.loading')}
    </p>
  )
}

export function ErrorBox({ error, onRetry }: { error: unknown; onRetry?: () => void }) {
  const { t } = useTranslation()
  return (
    <div className="error" role="alert">
      <p>{errorText(error)}</p>
      {onRetry && (
        <button type="button" onClick={onRetry}>
          {t('common.retry')}
        </button>
      )}
    </div>
  )
}

export function Empty({ children }: { children: ReactNode }) {
  return <p className="center muted">{children}</p>
}

type Query<T> = { data: T | undefined; error: unknown; refetch: () => unknown }

/** Shows a request: waiting, failed or done. */
export function Async<T>({ query, children }: { query: Query<T>; children: (data: T) => ReactNode }) {
  if (query.data !== undefined) return <>{children(query.data)}</>
  if (query.error) return <ErrorBox error={query.error} onRetry={() => query.refetch()} />
  return <Loading />
}

type Pages<T> = {
  items: T[]
  error: unknown
  isPending: boolean
  hasNextPage: boolean
  isFetchingNextPage: boolean
  refetch: () => unknown
  fetchNextPage: () => unknown
}

export function List<T extends { id: number }>(props: {
  query: Pages<T>
  empty: string
  children: (item: T) => ReactNode
}) {
  const { t } = useTranslation()
  const { query } = props
  if (query.isPending) return <Loading />
  if (query.error && query.items.length === 0) {
    return <ErrorBox error={query.error} onRetry={() => query.refetch()} />
  }
  if (query.items.length === 0) return <Empty>{props.empty}</Empty>
  return (
    <>
      <ul className="list">
        {query.items.map((item) => (
          <li key={item.id}>{props.children(item)}</li>
        ))}
      </ul>
      {query.error != null && <ErrorBox error={query.error} />}
      {query.hasNextPage && (
        <button
          type="button"
          disabled={query.isFetchingNextPage}
          onClick={() => query.fetchNextPage()}
        >
          {t('common.more')}
        </button>
      )}
    </>
  )
}

/** Runs something slow: remembers whether it is running and how it failed. */
export function useAction() {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<unknown>(null)
  const running = useRef(false)

  async function run(action: () => Promise<unknown>): Promise<boolean> {
    if (running.current) return false // a double tap
    running.current = true
    setBusy(true)
    setError(null)
    try {
      await action()
      return true
    } catch (failure) {
      setError(failure)
      return false
    } finally {
      running.current = false
      setBusy(false)
    }
  }
  return { busy, error, run }
}

export function Stars({ value, onRate }: { value: number | null; onRate: (value: number) => void }) {
  const { t } = useTranslation()
  return (
    <div className="stars">
      {[1, 2, 3, 4, 5].map((n) => (
        <button
          key={n}
          type="button"
          aria-label={t('result.star', { n })}
          aria-pressed={value !== null && n <= value}
          onClick={() => onRate(n)}
        >
          {value !== null && n <= value ? '★' : '☆'}
        </button>
      ))}
    </div>
  )
}

export function Picture({ src }: { src: string | null }) {
  const { t } = useTranslation()
  return src ? <img className="picture" src={src} alt={t('attempt.image')} loading="lazy" /> : null
}

/** One of several choices, side by side. */
export function Segments<T extends string>(props: {
  label: string
  value: T
  options: [T, string][]
  onChange: (value: T) => void
}) {
  return (
    <div className="segments" role="radiogroup" aria-label={props.label}>
      {props.options.map(([value, text]) => (
        <button
          key={value}
          type="button"
          role="radio"
          aria-checked={value === props.value}
          onClick={() => props.onChange(value)}
        >
          {text}
        </button>
      ))}
    </div>
  )
}

// ---------- Unsaved changes ----------
let unsaved: { discard?: () => void } | null = null

export function hasUnsaved(): boolean {
  return unsaved !== null
}

/** The user chose to leave without saving. */
export function discardUnsaved(): void {
  unsaved?.discard?.()
}

/** While `dirty`, going back and closing the app ask first. */
export function useUnsaved(dirty: boolean, discard?: () => void): void {
  const latest = useRef(discard)
  useEffect(() => {
    latest.current = discard
  })
  useEffect(() => {
    if (!dirty) return
    unsaved = { discard: () => latest.current?.() }
    confirmClosing(true)
    return () => {
      unsaved = null
      confirmClosing(false)
    }
  }, [dirty])
}
