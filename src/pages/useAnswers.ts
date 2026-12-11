import { useEffect, useRef, useState } from 'react'
import { api, ApiError } from '../api/client'
import type { Answers } from '../api/types'
import { readStored, removeStored, store } from '../storage'

type Status = 'saving' | 'failed' | 'signedOut'

const RETRY_MS = 3000

/** Answers of an attempt. Each is sent at once, and again and again until it is saved. */
export function useAnswers(
  attemptId: number,
  initial: Answers,
  on: { saved: (questionId: number, ids: number[]) => void; rejected: () => void },
) {
  const key = `answers:${attemptId}`
  const [unsent] = useState(() => readStored<Answers>(key) ?? {}) // from before the app was closed
  const [answers, setAnswers] = useState<Answers>({ ...initial, ...unsent })
  const [statuses, setStatuses] = useState<Record<number, Status>>({})
  const latest = useRef<Record<number, number[]>>({ ...unsent }) // not saved yet
  const sending = useRef(new Set<number>())
  const timers = useRef(new Set<ReturnType<typeof setTimeout>>())
  const closed = useRef(false)

  useEffect(() => {
    closed.current = false
    const pending = timers.current
    for (const id of Object.keys(latest.current)) start(Number(id))
    return () => {
      closed.current = true
      pending.forEach(clearTimeout)
    }
    // Once, for the answers left from the last time.
    // oxlint-disable-next-line exhaustive-deps
  }, [])

  function setStatus(questionId: number, status: Status | null) {
    setStatuses((old) => {
      const { [questionId]: _, ...rest } = old
      return status ? { ...rest, [questionId]: status } : rest
    })
  }

  function forget(questionId: number) {
    delete latest.current[questionId]
    if (Object.keys(latest.current).length > 0) store(key, latest.current)
    else removeStored(key)
  }

  // One request at a time for a question, so an older answer cannot land after a newer one.
  async function send(questionId: number) {
    if (sending.current.has(questionId)) return
    sending.current.add(questionId)
    let failure: Status | null = null
    while (latest.current[questionId]) {
      const ids = latest.current[questionId]
      try {
        await api('PUT', `/attempts/${attemptId}/answers/${questionId}`, { option_ids: ids })
        on.saved(questionId, ids)
      } catch (error) {
        if (error instanceof ApiError && error.status === 401) failure = 'signedOut'
        else if (error instanceof ApiError && error.isTemporary) failure = 'failed'
        else {
          forget(questionId)
          on.rejected() // finished on another device, for example
        }
        break
      }
      if (latest.current[questionId] === ids) forget(questionId)
    }
    sending.current.delete(questionId)
    if (closed.current) return
    setStatus(questionId, failure)
    if (failure) {
      const timer = setTimeout(() => {
        timers.current.delete(timer)
        void send(questionId)
      }, RETRY_MS)
      timers.current.add(timer)
    }
  }

  function start(questionId: number) {
    setStatus(questionId, 'saving')
    void send(questionId)
  }

  function choose(questionId: number, ids: number[]) {
    setAnswers((old) => ({ ...old, [questionId]: ids }))
    latest.current[questionId] = ids
    store(key, latest.current)
    start(questionId)
  }

  const all = Object.values(statuses)
  return {
    answers,
    choose,
    isSaving: all.includes('saving'),
    isSignedOut: all.includes('signedOut'),
    hasFailed: all.includes('failed') || all.includes('signedOut'),
  }
}
