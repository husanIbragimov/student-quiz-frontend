import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import { useCategories, usePages } from '../api/hooks'
import type { QuizCard } from '../api/types'
import { List } from '../components/ui'

export function Global() {
  const { t } = useTranslation()
  const categories = useCategories()
  const [text, setText] = useState('')
  const [category, setCategory] = useState('')
  const search = useDelayed(text.trim())

  const params: Record<string, string> = {}
  if (search) params.search = search
  if (category) params.category_id = category
  const quizzes = usePages<QuizCard>('quizzes', '/quizzes', params)

  return (
    <>
      <h1>{t('tabs.global')}</h1>
      <input
        type="search"
        maxLength={100}
        placeholder={t('quiz.search')}
        aria-label={t('quiz.search')}
        value={text}
        onChange={(event) => setText(event.target.value)}
      />
      {categories.data && categories.data.length > 0 && (
        <select
          aria-label={t('edit.category')}
          value={category}
          onChange={(event) => setCategory(event.target.value)}
        >
          <option value="">{t('quiz.all')}</option>
          {categories.data.map(({ id, name }) => (
            <option key={id} value={id}>
              {name}
            </option>
          ))}
        </select>
      )}
      <List query={quizzes} empty={t(search || category ? 'quiz.nothing' : 'quiz.noneYet')}>
        {(quiz) => (
          <Link to={`/q/${quiz.code}`} className="card">
            <strong>{quiz.title}</strong>
            <QuizFacts quiz={quiz} />
          </Link>
        )}
      </List>
    </>
  )
}

export function QuizFacts({ quiz }: { quiz: QuizCard }) {
  const { t } = useTranslation()
  return (
    <span className="muted">
      {[
        quiz.category?.name,
        t('quiz.questions', { n: quiz.question_count }),
        quiz.rating_avg !== null && `★ ${quiz.rating_avg} (${quiz.rating_count})`,
        quiz.author_name && t('quiz.author', { name: quiz.author_name }),
      ]
        .filter(Boolean)
        .join(' · ')}
    </span>
  )
}

/** The value once it has stopped changing: one request per pause, not per letter. */
function useDelayed(value: string): string {
  const [delayed, setDelayed] = useState(value)
  useEffect(() => {
    const timer = setTimeout(() => setDelayed(value), 300)
    return () => clearTimeout(timer)
  }, [value])
  return delayed
}
