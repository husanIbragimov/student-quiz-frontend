import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import { usePages } from '../api/hooks'
import type { MyQuiz } from '../api/types'
import { List } from '../components/ui'

export function MyQuizzes() {
  const { t } = useTranslation()
  const quizzes = usePages<MyQuiz>('my', '/quizzes/my')
  return (
    <>
      <h1>{t('tabs.my')}</h1>
      <Link to="/quizzes/new" className="button primary">
        {t('my.new')}
      </Link>
      <List query={quizzes} empty={t('my.empty')}>
        {(quiz) => (
          <Link to={`/quizzes/${quiz.id}`} className="card">
            <strong>{quiz.title}</strong>
            <span className="muted">
              {[
                quiz.status === 'draft' && t('my.draft'),
                quiz.is_hidden && t('my.hidden'),
                t('quiz.questions', { n: quiz.question_count }),
              ]
                .filter(Boolean)
                .join(' · ')}
            </span>
          </Link>
        )}
      </List>
    </>
  )
}
