import { useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { api } from '../api/client'
import type { AttemptResult } from '../api/types'
import { ErrorBox, Picture, Segments, Stars, useAction } from '../components/ui'
import { RichText } from '../rich-text/RichText'
import { share } from '../telegram/telegram'
import { useStart } from './QuizPage'

export function Result({ result }: { result: AttemptResult }) {
  const { t } = useTranslation()
  const client = useQueryClient()
  const start = useStart()
  const { busy, error, run } = useAction()
  const { quiz } = result

  async function rate(value: number) {
    if (!quiz) return
    await api('PUT', `/quizzes/${quiz.id}/rating`, { value })
    client.setQueryData(['attempt', result.id], { ...result, quiz: { ...quiz, my_rating: value } })
    void client.invalidateQueries({ queryKey: ['quiz', quiz.code] })
    void client.invalidateQueries({ queryKey: ['quizzes'] })
  }

  return (
    <>
      <h1 className="center">{result.quiz_title}</h1>
      <div className="center">
        <div className={`grade big grade-${result.grade}`} aria-label={t('result.grade')}>
          {result.grade}
        </div>
        <p>{`${result.percent}% · ${result.correct_count}/${result.total}`}</p>
        {quiz?.can_rate && (
          <>
            <p className="muted">{t('result.rate')}</p>
            <Stars value={quiz.my_rating} onRate={(value) => run(() => rate(value))} />
          </>
        )}
      </div>
      {error != null && <ErrorBox error={error} />}
      {quiz && (
        <div className="row stretch">
          <button type="button" disabled={busy} onClick={() => run(() => start(quiz.code, true))}>
            {t('result.again')}
          </button>
          <button
            type="button"
            className="primary"
            onClick={() => share(quiz.share_url, result.quiz_title)}
          >
            {t('common.share')}
          </button>
        </div>
      )}
      <Review result={result} />
    </>
  )
}

function Review({ result }: { result: AttemptResult }) {
  const { t } = useTranslation()
  const [filter, setFilter] = useState<'mistakes' | 'all'>('mistakes')

  const questions = result.questions.map((question, index) => {
    const chosen = result.answers[question.id] ?? []
    const isRight = question.options.every(({ id, is_correct }) => chosen.includes(id) === is_correct)
    return { ...question, n: index + 1, chosen, isRight }
  })
  const shown = filter === 'all' ? questions : questions.filter(({ isRight }) => !isRight)

  return (
    <>
      <Segments
        label={t('result.mistakes')}
        value={filter}
        options={[
          ['mistakes', t('result.mistakes')],
          ['all', t('result.allAnswers')],
        ]}
        onChange={setFilter}
      />
      {shown.length === 0 && <p className="center muted">{t('result.noMistakes')}</p>}
      {shown.map((question) => (
        <section key={question.id} className="card">
          <div className="question">
            {question.n}. <RichText source={question.text} />
            <Picture src={question.image} />
          </div>
          {question.chosen.length === 0 && <p className="muted">{t('result.noAnswer')}</p>}
          {question.options.map((option) => {
            const isChosen = question.chosen.includes(option.id)
            const notes = [
              option.is_correct && t('result.right'),
              isChosen && t('result.yours'),
            ].filter(Boolean)
            return (
              <div
                key={option.id}
                className={`review ${option.is_correct ? 'right' : isChosen ? 'wrong' : ''}`}
              >
                {option.is_correct ? '✓ ' : isChosen ? '✕ ' : ''}
                <RichText source={option.text} />
                <Picture src={option.image} />
                {notes.length > 0 && <span className="muted"> ({notes.join(', ')})</span>}
              </div>
            )
          })}
        </section>
      ))}
    </>
  )
}
