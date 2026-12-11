import { useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useNavigate, useParams } from 'react-router'
import { api, ApiError } from '../api/client'
import type { Question, QuestionOption } from '../api/types'
import { ImagePicker, type Image } from '../components/ImagePicker'
import { Async, ErrorBox, useAction, useUnsaved } from '../components/ui'
import { RichTextInput } from '../rich-text/RichTextInput'
import { confirm } from '../telegram/telegram'
import { useQuizDetail } from './QuizEdit'

const MAX_OPTIONS = 10

type OptionForm = QuestionOption & { key: number }

let lastKey = 0
const toForm = (option: QuestionOption): OptionForm => ({ ...option, key: ++lastKey })
const emptyOption = () => toForm({ text: '', image_id: null, image: null, is_correct: false })

export function QuestionEdit() {
  const { quizId = '', questionId = '' } = useParams()
  const quiz = useQuizDetail(quizId)
  return (
    <Async query={quiz}>
      {({ questions }) => {
        if (questionId === 'new') return <QuestionForm quizId={quizId} question={null} />
        const question = questions.find(({ id }) => String(id) === questionId)
        if (!question) return <ErrorBox error={new ApiError(404, 'question_not_found')} />
        return <QuestionForm quizId={quizId} question={question} />
      }}
    </Async>
  )
}

function QuestionForm({ quizId, question }: { quizId: string; question: Question | null }) {
  const { t } = useTranslation()
  const client = useQueryClient()
  const navigate = useNavigate()
  const { busy, error, run } = useAction()
  const [dirty, setDirty] = useState(false)
  const [text, setText] = useState(question?.text ?? '')
  const [image, setImage] = useState<Image>({
    image_id: question?.image_id ?? null,
    image: question?.image ?? null,
  })
  const [options, setOptions] = useState<OptionForm[]>(
    () => question?.options.map(toForm) ?? [emptyOption(), emptyOption()],
  )
  useUnsaved(dirty)

  function changeOption(key: number, changes: Partial<QuestionOption>) {
    setDirty(true)
    setOptions((old) =>
      old.map((option) => (option.key === key ? { ...option, ...changes } : option)),
    )
  }

  async function leave() {
    await client.invalidateQueries({ queryKey: ['my-quiz', quizId] })
    void client.invalidateQueries({ queryKey: ['my'] })
    if (window.history.state?.idx > 0) navigate(-1)
    else navigate(`/quizzes/${quizId}`, { replace: true })
  }

  async function save() {
    const body = {
      text,
      image_id: image.image_id,
      options: options.map(({ text, image_id, is_correct }) => ({ text, image_id, is_correct })),
    }
    if (question) await api('PUT', `/questions/${question.id}`, body)
    else await api('POST', `/quizzes/${quizId}/questions`, body)
    await leave()
  }

  async function remove() {
    if (!question || !(await confirm(t('edit.deleteQuestionSure')))) return
    await api('DELETE', `/questions/${question.id}`)
    await leave()
  }

  return (
    <>
      <h2>{t('question.text')}</h2>
      <RichTextInput
        label={t('question.text')}
        value={text}
        onChange={(value) => {
          setText(value)
          setDirty(true)
        }}
      />
      <ImagePicker
        value={image}
        onChange={(value) => {
          setImage(value)
          setDirty(true)
        }}
      />

      <h2>{t('question.options')}</h2>
      <p className="muted">{t('question.hint')}</p>
      {options.map((option, index) => {
        const n = index + 1
        return (
          <div key={option.key} className="card option-edit">
            <div className="row">
              <input
                type="checkbox"
                aria-label={t('question.correct', { n })}
                checked={option.is_correct}
                onChange={(event) => changeOption(option.key, { is_correct: event.target.checked })}
              />
              <RichTextInput
                label={t('question.option', { n })}
                value={option.text}
                onChange={(value) => changeOption(option.key, { text: value })}
              />
              <button
                type="button"
                className="link"
                aria-label={t('question.removeOption', { n })}
                onClick={() => {
                  setDirty(true)
                  setOptions((old) => old.filter(({ key }) => key !== option.key))
                }}
              >
                ✕
              </button>
            </div>
            <ImagePicker value={option} onChange={(value) => changeOption(option.key, value)} />
          </div>
        )
      })}
      <button
        type="button"
        disabled={options.length >= MAX_OPTIONS}
        onClick={() => setOptions((old) => [...old, emptyOption()])}
      >
        + {t('question.addOption')}
      </button>

      {error != null && <ErrorBox error={error} />}
      <button type="button" className="primary" disabled={busy} onClick={() => run(save)}>
        {busy ? t('common.saving') : t('common.save')}
      </button>
      {question && (
        <button type="button" className="danger" disabled={busy} onClick={() => run(remove)}>
          {t('edit.deleteQuestion')}
        </button>
      )}
    </>
  )
}
