import { useEffect, useRef, useState } from 'react'
import { api, ApiError } from '../api/client'
import type { Answers } from '../api/types'

type Status = 'saving' | 'failed'

const RETRY_MS = 3000

/** Answers of an attempt. Each is sent at once, and again and again until it is saved. */
export function useAnswers(
  attemptId: number,
  initial: Answers,
  on: { saved: (questionId: number, ids: number[]) => void; rejected: () => void },
) {
  const [answers, setAnswers] = useState(initial)
  const [statuses, setStatuses] = useState<Record<number, Status>>({})
  const latest = useRef<Record<number, number[]>>({}) // not saved yet
  const sending = useRef(new Set<number>())
  const timers = useRef(new Set<ReturnType<typeof setTimeout>>())
  const closed = useRef(false)

  useEffect(() => {
    closed.current = false
    const pending = timers.current
    return () => {
      closed.current = true
      pending.forEach(clearTimeout)
    }
  }, [])

  function setStatus(questionId: number, status: Status | null) {
    setStatuses((old) => {
      const { [questionId]: _, ...rest } = old
      return status ? { ...rest, [questionId]: status } : rest
    })
  }

  // One request at a time for a question, so an older answer cannot land after a newer one.
  async function send(questionId: number) {
    if (sending.current.has(questionId)) return
    sending.current.add(questionId)
    let retry = false
    while (latest.current[questionId]) {
      const ids = latest.current[questionId]
      try {
        await api('PUT', `/attempts/${attemptId}/answers/${questionId}`, { option_ids: ids })
        on.saved(questionId, ids)
      } catch (error) {
        if (error instanceof ApiError && error.isTemporary) retry = true
        else {
          delete latest.current[questionId]
          on.rejected() // finished on another device, for example
        }
        break
      }
      if (latest.current[questionId] === ids) delete latest.current[questionId]
    }
    sending.current.delete(questionId)
    if (closed.current) return
    setStatus(questionId, retry ? 'failed' : null)
    if (retry) {
      const timer = setTimeout(() => {
        timers.current.delete(timer)
        void send(questionId)
      }, RETRY_MS)
      timers.current.add(timer)
    }
  }

  function choose(questionId: number, ids: number[]) {
    setAnswers((old) => ({ ...old, [questionId]: ids }))
    latest.current[questionId] = ids
    setStatus(questionId, 'saving')
    void send(questionId)
  }

  const all = Object.values(statuses)
  return {
    answers,
    choose,
    isSaving: all.includes('saving'),
    hasFailed: all.includes('failed'),
  }
}
