import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useParams } from 'react-router'
import { api } from '../api/client'
import type { Attempt, AttemptInProgress, AttemptResult } from '../api/types'
import { Async, ErrorBox, Picture, useAction, useUnsaved } from '../components/ui'
import { RichText } from '../rich-text/RichText'
import { confirm } from '../telegram/telegram'
import { Result } from './Result'
import { useAnswers } from './useAnswers'

export function AttemptPage() {
  const { attemptId = '' } = useParams()
  const attempt = useQuery({
    queryKey: ['attempt', Number(attemptId)],
    queryFn: () => api<Attempt>('GET', `/attempts/${attemptId}`),
    staleTime: 0,
    // Coming back to the app must not replace what is being answered.
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  })
  return (
    <Async query={attempt}>
      {(data) =>
        data.status === 'finished' ? (
          <Result key={data.id} result={data} />
        ) : (
          <Solve key={data.id} attempt={data} />
        )
      }
    </Async>
  )
}

export function Solve({ attempt }: { attempt: AttemptInProgress }) {
  const { t } = useTranslation()
  const client = useQueryClient()
  const { busy, error, run } = useAction()
  const key = ['attempt', attempt.id]
  const { answers, choose, isSaving, isSignedOut, hasFailed } = useAnswers(attempt.id, attempt.answers, {
    // Remembered for coming back to this page.
    saved: (questionId, ids) =>
      client.setQueryData<Attempt>(key, (old) =>
        old && { ...old, answers: { ...old.answers, [questionId]: ids } },
      ),
    rejected: () => void client.invalidateQueries({ queryKey: key }),
  })
  useUnsaved(isSaving || hasFailed)
  const total = attempt.questions.length
  const isAnswered = (id: number) => (answers[id]?.length ?? 0) > 0
  // Continue from the first question without an answer, or from the end.
  const [index, setIndex] = useState(() => {
    const first = attempt.questions.findIndex(({ id }) => !isAnswered(id))
    return first === -1 ? total - 1 : first
  })
  const current = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    window.scrollTo(0, 0)
    current.current?.scrollIntoView?.({ block: 'nearest', inline: 'center' })
  }, [index])
  const question = attempt.questions[index]
  const chosen = answers[question.id] ?? []

  function toggle(optionId: number) {
    if (!question.multiple) choose(question.id, [optionId])
    else if (chosen.includes(optionId)) choose(question.id, chosen.filter((id) => id !== optionId))
    else choose(question.id, [...chosen, optionId])
  }

  async function finish() {
    const n = attempt.questions.filter(({ id }) => !isAnswered(id)).length
    const sure = n > 0 ? t('attempt.unanswered', { n }) : t('attempt.finishSure')
    if (!(await confirm(sure))) return
    const result = await api<AttemptResult>('POST', `/attempts/${attempt.id}/finish`)
    client.setQueryData(key, result)
    void client.invalidateQueries({ queryKey: ['attempts'] })
  }

  const isLast = index === total - 1
  return (
    <>
      <div className="row muted">
        <span className="grow">{attempt.quiz_title}</span>
        <span>{t('attempt.progress', { n: index + 1, total })}</span>
      </div>
      <div className="numbers">
        {attempt.questions.map(({ id }, i) => (
          <button
            key={id}
            ref={i === index ? current : undefined}
            type="button"
            className={isAnswered(id) ? 'answered' : ''}
            aria-label={t('attempt.question', { n: i + 1 })}
            aria-current={i === index}
            onClick={() => setIndex(i)}
          >
            {i + 1}
          </button>
        ))}
      </div>

      <div className="question">
        <RichText source={question.text} />
        <Picture src={question.image} />
      </div>
      {question.multiple && <p className="badge">{t('attempt.multiple')}</p>}
      <div key={question.id} className="options">
        {question.options.map((option) => (
          <label key={option.id} className="card option">
            <input
              type={question.multiple ? 'checkbox' : 'radio'}
              name={`question-${question.id}`}
              checked={chosen.includes(option.id)}
              disabled={busy}
              onChange={() => toggle(option.id)}
            />
            <span className="grow">
              <RichText source={option.text} />
              <Picture src={option.image} />
            </span>
          </label>
        ))}
      </div>

      <p className="muted saving" role="status">
        {hasFailed
          ? `⚠ ${t(isSignedOut ? 'attempt.signedOut' : 'attempt.notSaved')}`
          : isSaving
            ? t('attempt.saving')
            : ''}
      </p>
      {error != null && <ErrorBox error={error} />}
      <div className="row stretch">
        <button type="button" disabled={index === 0} onClick={() => setIndex(index - 1)}>
          {t('attempt.back')}
        </button>
        <button
          type="button"
          className={isLast ? '' : 'primary'}
          disabled={isLast}
          onClick={() => setIndex(index + 1)}
        >
          {t('attempt.next')}
        </button>
      </div>
      <button
        type="button"
        className={isLast ? 'primary' : ''}
        disabled={busy || isSaving || hasFailed}
        onClick={() => run(finish)}
      >
        {t('attempt.finish')}
      </button>
    </>
  )
}
