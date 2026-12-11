import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import { usePages } from '../api/hooks'
import type { HistoryItem } from '../api/types'
import { List } from '../components/ui'

export function History() {
  const { t, i18n } = useTranslation()
  const attempts = usePages<HistoryItem>('attempts', '/attempts')
  const date = (value: string) =>
    new Date(value).toLocaleString(i18n.language, { dateStyle: 'medium', timeStyle: 'short' })
  return (
    <>
      <h1>{t('tabs.history')}</h1>
      <List query={attempts} empty={t('history.empty')}>
        {(item) => (
          <Link to={`/attempts/${item.id}`} className="card row">
            <span className="grow">
              <strong>{item.quiz_title}</strong>
              <span className="muted">
                {item.status === 'finished'
                  ? `${item.percent}% · ${item.correct_count}/${item.total}`
                  : t('history.inProgress')}
                {' · '}
                {date(item.created_at)}
              </span>
            </span>
            {item.grade !== null && <span className={`grade grade-${item.grade}`}>{item.grade}</span>}
          </Link>
        )}
      </List>
    </>
  )
}
