import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { Link, useNavigate, useParams } from 'react-router'
import { api, ApiError } from '../api/client'
import type { Attempt, QuizCard } from '../api/types'
import { Async, ErrorBox, useAction } from '../components/ui'
import { share } from '../telegram/telegram'
import { QuizFacts } from './Global'

/** Starts an attempt or continues the unfinished one. */
export function useStart() {
  const client = useQueryClient()
  const navigate = useNavigate()
  return async (code: string, replace = false) => {
    const attempt = await api<Attempt>('POST', `/quizzes/by-code/${code}/attempts`)
    client.setQueryData(['attempt', attempt.id], attempt)
    void client.invalidateQueries({ queryKey: ['attempts'] })
    navigate(`/attempts/${attempt.id}`, { replace })
  }
}

export function QuizPage() {
  const { t } = useTranslation()
  const { code = '' } = useParams()
  const start = useStart()
  const { busy, error, run } = useAction()
  const quiz = useQuery({
    queryKey: ['quiz', code],
    queryFn: () => api<QuizCard>('GET', `/quizzes/by-code/${encodeURIComponent(code)}`),
  })

  if (quiz.error instanceof ApiError && quiz.error.status === 404) return <QuizNotFound />
  return (
    <Async query={quiz}>
      {(card) => (
        <>
          <h1>{card.title}</h1>
          <QuizFacts quiz={card} />
          {card.description && <p className="pre">{card.description}</p>}
          {error != null && <ErrorBox error={error} />}
          <button
            type="button"
            className="primary"
            disabled={busy}
            onClick={() => run(() => start(code))}
          >
            {t('quiz.start')}
          </button>
          <button type="button" onClick={() => share(card.share_url, card.title)}>
            {t('common.share')}
          </button>
          {card.is_mine && (
            <Link to={`/quizzes/${card.id}`} className="button">
              {t('quiz.edit')}
            </Link>
          )}
        </>
      )}
    </Async>
  )
}

function QuizNotFound() {
  const { t } = useTranslation()
  return (
    <div className="center">
      <h1>{t('quiz.notFound')}</h1>
      <p>{t('quiz.notFoundText')}</p>
      <Link to="/" className="button">
        {t('common.home')}
      </Link>
    </div>
  )
}
