import { useCallback, useEffect, useRef, useState } from 'react'

const DELAY_MS = 800

/** Saves the newest value soon after it changes, and at once when the page is left. */
export function useAutosave<T>(save: (value: T) => Promise<void>) {
  const pending = useRef<{ value: T } | null>(null)
  const queue = useRef<Promise<void>>(Promise.resolve())
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)
  const latest = useRef(save)
  const [status, setStatus] = useState<'saving' | 'saved' | 'failed' | null>(null)
  const [error, setError] = useState<unknown>(null)

  useEffect(() => {
    latest.current = save
  })

  /** Resolves when everything is saved. */
  const flush = useCallback((): Promise<void> => {
    clearTimeout(timer.current)
    const result = queue.current.then(async () => {
      const change = pending.current
      if (!change) return
      pending.current = null
      setStatus('saving')
      setError(null)
      try {
        await latest.current(change.value)
        if (!pending.current) setStatus('saved')
      } catch (failure) {
        pending.current ??= change
        setStatus('failed')
        setError(failure)
        throw failure
      }
    })
    queue.current = result.catch(() => {})
    return result
  }, [])

  const schedule = useCallback(
    (value: T) => {
      pending.current = { value }
      setStatus(null)
      clearTimeout(timer.current)
      timer.current = setTimeout(() => flush().catch(() => {}), DELAY_MS)
    },
    [flush],
  )

  /** What was typed cannot be saved now, an empty title for example. */
  const cancel = useCallback(() => {
    pending.current = null
    setStatus(null)
    clearTimeout(timer.current)
  }, [])

  useEffect(
    () => () => {
      flush().catch(() => {})
    },
    [flush],
  )

  return { status, error, schedule, cancel, flush }
}
