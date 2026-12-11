import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useNavigate, useParams } from 'react-router'
import { api } from '../api/client'
import { useCategories } from '../api/hooks'
import type { MyQuiz, QuizDetail, Visibility } from '../api/types'
import { Async, ErrorBox, Segments, useAction, useUnsaved } from '../components/ui'
import { RichText } from '../rich-text/RichText'
import { confirm, share } from '../telegram/telegram'
import { useAutosave } from './useAutosave'

type Settings = {
  title: string
  description: string
  category_id: number | null
  visibility: Visibility
}

export function useQuizDetail(quizId: string) {
  return useQuery({
    queryKey: ['my-quiz', quizId],
    queryFn: () => api<QuizDetail>('GET', `/quizzes/${quizId}`),
  })
}

export function NewQuiz() {
  const { t } = useTranslation()
  const client = useQueryClient()
  const navigate = useNavigate()

  const { busy, error, run } = useAction()
  const [form, setForm] = useState<Settings>({
    title: '',
    description: '',
    category_id: null,
    visibility: 'link',
  })

  async function create() {
    const quiz = await api<MyQuiz>('POST', '/quizzes', form)
    void client.invalidateQueries({ queryKey: ['my'] })
    navigate(`/quizzes/${quiz.id}`, { replace: true })
  }

  return (
    <>
      <h1>{t('my.new')}</h1>
      <form
        onSubmit={(event) => {
          event.preventDefault()
          void run(create)
        }}
      >
        <SettingsFields value={form} onChange={setForm} />
        {error != null && <ErrorBox error={error} />}
        <button type="submit" className="primary" disabled={busy || !form.title.trim()}>
          {t('edit.create')}
        </button>
      </form>
    </>
  )
}

export function QuizEdit() {
  const { quizId = '' } = useParams()
  return (
    <Async query={useQuizDetail(quizId)}>{(quiz) => <Editor key={quiz.id} quiz={quiz} />}</Async>
  )
}

function Editor({ quiz }: { quiz: QuizDetail }) {
  const { t } = useTranslation()
  const client = useQueryClient()
  const navigate = useNavigate()
  const { busy, error, run } = useAction()
  const path = `/quizzes/${quiz.id}`

  const refresh = () =>
    Promise.all([
      client.invalidateQueries({ queryKey: ['my-quiz', String(quiz.id)] }),
      client.invalidateQueries({ queryKey: ['my'] }),
      client.invalidateQueries({ queryKey: ['quizzes'] }),
      client.invalidateQueries({ queryKey: ['quiz', quiz.code] }),
    ])

  const { title, description, category_id, visibility } = quiz
  const [form, setForm] = useState<Settings>({ title, description, category_id, visibility })
  const autosave = useAutosave<Settings>(async (settings) => {
    await api('PATCH', path, settings)
    await refresh()
  })
  useUnsaved(autosave.status === 'failed')

  function change(settings: Settings) {
    setForm(settings)
    if (settings.title.trim()) autosave.schedule(settings)
    else autosave.cancel()
  }

  async function publish() {
    await autosave.flush()
    await api('POST', `${path}/publish`)
    await refresh()
  }

  async function move(index: number, step: number) {
    const ids = quiz.questions.map((question) => question.id)
    ;[ids[index], ids[index + step]] = [ids[index + step], ids[index]]
    await api('PUT', `${path}/questions/order`, { ids })
    await refresh()
  }

  async function remove() {
    if (!(await confirm(t('edit.deleteQuizSure')))) return
    await api('DELETE', path)
    void refresh()
    navigate('/my', { replace: true })
  }

  const ready = quiz.questions.every((question) => question.problems.length === 0)
  return (
    <>
      <h1>{quiz.title}</h1>
      {error != null && <ErrorBox error={error} />}
      {quiz.status === 'published' ? (
        <>
          <p className="muted">
            {quiz.is_hidden ? t('my.hidden') : `✓ ${t('edit.published')}`}
          </p>
          <button
            type="button"
            className="primary"
            onClick={() => share(quiz.share_url, quiz.title)}
          >
            {t('common.share')}
          </button>
        </>
      ) : (
        <>
          <button
            type="button"
            className="primary"
            disabled={busy || !ready || quiz.questions.length === 0}
            onClick={() => run(publish)}
          >
            {t('edit.publish')}
          </button>
          {quiz.questions.length === 0 && <p className="muted">{t('edit.noQuestions')}</p>}
          {!ready && <p className="muted">{t('edit.notReady')}</p>}
        </>
      )}

      <h2>{t('edit.questions')}</h2>
      <ol className="list">
        {quiz.questions.map((question, index) => (
          <li key={question.id} className="card question-row">
            <Link to={`${path}/questions/${question.id}`}>
              {index + 1}. <RichText source={question.text || t('edit.noText')} />
              {question.problems.map((problem) => (
                <span key={problem} className="problem">
                  ⚠ {t(`problems.${problem}`)}
                </span>
              ))}
            </Link>
            <span className="row">
              <button
                type="button"
                aria-label={t('edit.up')}
                disabled={busy || index === 0}
                onClick={() => run(() => move(index, -1))}
              >
                ↑
              </button>
              <button
                type="button"
                aria-label={t('edit.down')}
                disabled={busy || index === quiz.questions.length - 1}
                onClick={() => run(() => move(index, 1))}
              >
                ↓
              </button>
            </span>
          </li>
        ))}
      </ol>
      <Link to={`${path}/questions/new`} className="button">
        + {t('edit.addQuestion')}
      </Link>

      <h2>{t('edit.settings')}</h2>
      <form onSubmit={(event) => event.preventDefault()}>
        <SettingsFields value={form} onChange={change} />
      </form>
      {autosave.error != null && (
        <ErrorBox error={autosave.error} onRetry={() => autosave.flush().catch(() => {})} />
      )}
      <p className="muted saving" role="status">
        {autosave.status === 'saving' && t('common.saving')}
        {autosave.status === 'saved' && `✓ ${t('edit.saved')}`}
      </p>
      <button type="button" className="danger" disabled={busy} onClick={() => run(remove)}>
        {t('edit.deleteQuiz')}
      </button>
    </>
  )
}

function SettingsFields(props: { value: Settings; onChange: (value: Settings) => void }) {
  const { t } = useTranslation()
  const categories = useCategories()
  const form = props.value
  const change = (changes: Partial<Settings>) => props.onChange({ ...form, ...changes })

  return (
    <>
      <label>
        {t('edit.title')}
        <input
          required
          maxLength={200}
          value={form.title}
          onChange={(event) => change({ title: event.target.value })}
        />
      </label>
      <label>
        {t('edit.description')}
        <textarea
          rows={3}
          maxLength={2000}
          value={form.description}
          onChange={(event) => change({ description: event.target.value })}
        />
      </label>
      {categories.data && categories.data.length > 0 && (
        <label>
          {t('edit.category')}
          <select
            value={form.category_id ?? ''}
            onChange={(event) =>
              change({ category_id: event.target.value ? Number(event.target.value) : null })
            }
          >
            <option value="">{t('edit.noCategory')}</option>
            {categories.data.map(({ id, name }) => (
              <option key={id} value={id}>
                {name}
              </option>
            ))}
          </select>
        </label>
      )}
      <span>{t('edit.visibility')}</span>
      <Segments
        label={t('edit.visibility')}
        value={form.visibility}
        options={[
          ['link', t('edit.link')],
          ['public', t('edit.public')],
        ]}
        onChange={(value) => change({ visibility: value })}
      />
    </>
  )
}
