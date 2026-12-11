import { useEffect, useRef } from 'react'

const handlers: (() => void)[] = []

/** While the component is on the screen, Telegram's back button calls `handler`. */
export function useBack(handler: () => void): void {
  const latest = useRef(handler)
  useEffect(() => {
    latest.current = handler
  })
  useEffect(() => {
    const call = () => latest.current()
    handlers.push(call)
    return () => {
      handlers.splice(handlers.indexOf(call), 1)
    }
  }, [])
}

/** True when something on the page took the press. */
export function handleBack(): boolean {
  const handler = handlers.at(-1)
  handler?.()
  return handler !== undefined
}
