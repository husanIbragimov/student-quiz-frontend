import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { api } from '../api/client'
import { useCategories, useMe, usePages } from '../api/hooks'
import type { AdminPage, Language, QuizFields } from '../api/types'
import { Async, ErrorBox, List, Segments, useAction, useUnsaved } from '../components/ui'
import { confirm } from '../telegram/telegram'

export function Admin() {
  const { t } = useTranslation()
  const me = useMe()
  const [tab, setTab] = useState<'pages' | 'categories' | 'quizzes'>('pages')
  if (!me.data?.is_superuser) return null
  return (
    <>
      <h1>{t('profile.admin')}</h1>
      <Segments
        label={t('profile.admin')}
        value={tab}
        options={[
          ['pages', t('admin.pages')],
          ['categories', t('admin.categories')],
          ['quizzes', t('admin.quizzes')],
        ]}
        onChange={setTab}
      />
      {tab === 'pages' && <Pages />}
      {tab === 'categories' && <Categories />}
      {tab === 'quizzes' && <Quizzes />}
    </>
  )
}

// ---------- Guide and legal pages ----------
function Pages() {
  const { t } = useTranslation()
  const client = useQueryClient()
  const pages = useQuery({
    queryKey: ['admin-pages'],
    queryFn: () => api<AdminPage[]>('GET', '/admin/content'),
  })
  const [open, setOpen] = useState<AdminPage | null>(null)

  async function close() {
    await client.invalidateQueries({ queryKey: ['admin-pages'] })
    void client.invalidateQueries({ queryKey: ['content'] })
    setOpen(null)
  }

  if (open) return <PageForm page={open} onClose={close} />
  const empty = { uz: '', ru: '', en: '' }
  return (
    <Async query={pages}>
      {(items) => (
        <>
          <ul className="list">
            {items.map((page) => (
              <li key={page.id}>
                <button type="button" className="card" onClick={() => setOpen(page)}>
                  <strong>{page.title.uz}</strong>
                  <span className="muted">{t(`profile.${page.kind}`)}</span>
                </button>
              </li>
            ))}
          </ul>
          <button
            type="button"
            onClick={() =>
              setOpen({ id: 0, kind: 'guide', position: items.length + 1, title: empty, body: empty })
            }
          >
            + {t('admin.newPage')}
          </button>
        </>
      )}
    </Async>
  )
}

function PageForm({ page, onClose }: { page: AdminPage; onClose: () => Promise<void> }) {
  const { t } = useTranslation()
  const { busy, error, run } = useAction()
  const [form, setForm] = useState(page)
  const [language, setLanguage] = useState<Language>('uz')
  useUnsaved(form !== page)

  const complete = Object.values({ ...form.title }).concat(Object.values(form.body)).every((s) => s.trim())

  async function save() {
    const { kind, position, title, body } = form
    if (page.id) await api('PATCH', `/admin/content/${page.id}`, { position, title, body })
    else await api('POST', '/admin/content', { kind, position, title, body })
    await onClose()
  }

  async function remove() {
    if (!(await confirm(t('admin.deleteSure')))) return
    await api('DELETE', `/admin/content/${page.id}`)
    await onClose()
  }

  return (
    <>
      <Segments
        label={t('profile.language')}
        value={language}
        options={[
          ['uz', 'O‘zbekcha'],
          ['ru', 'Русский'],
          ['en', 'English'],
        ]}
        onChange={setLanguage}
      />
      <label>
        {t('admin.pageTitle')}
        <input
          value={form.title[language]}
          onChange={(event) =>
            setForm({ ...form, title: { ...form.title, [language]: event.target.value } })
          }
        />
      </label>
      <label>
        {t('admin.pageBody')}
        <textarea
          rows={14}
          value={form.body[language]}
          onChange={(event) =>
            setForm({ ...form, body: { ...form.body, [language]: event.target.value } })
          }
        />
      </label>
      <label>
        {t('admin.position')}
        <input
          type="number"
          value={form.position}
          onChange={(event) => setForm({ ...form, position: Number(event.target.value) })}
        />
      </label>
      {error != null && <ErrorBox error={error} />}
      <button
        type="button"
        className="primary"
        disabled={busy || !complete}
        onClick={() => run(save)}
      >
        {t('common.save')}
      </button>
      <button type="button" onClick={() => void onClose()}>
        {t('common.cancel')}
      </button>
      {page.id > 0 && (
        <button type="button" className="danger" disabled={busy} onClick={() => run(remove)}>
          {t('common.delete')}
        </button>
      )}
    </>
  )
}

// ---------- Subjects ----------
function Categories() {
  const { t } = useTranslation()
  const client = useQueryClient()
  const categories = useCategories()
  const { busy, error, run } = useAction()
  const [name, setName] = useState('')
  const refresh = () => client.invalidateQueries({ queryKey: ['categories'] })

  async function add() {
    await api('POST', '/category/create', { name: name.trim() })
    setName('')
    await refresh()
  }

  async function remove(id: number) {
    if (!(await confirm(t('admin.deleteSure')))) return
    await api('DELETE', `/category/${id}`)
    await refresh()
  }

  return (
    <Async query={categories}>
      {(items) => (
        <>
          {error != null && <ErrorBox error={error} />}
          <ul className="list">
            {items.map((category) => (
              <li key={category.id} className="card row">
                <span className="grow">{category.name}</span>
                <button
                  type="button"
                  className="link"
                  aria-label={`${t('common.delete')}: ${category.name}`}
                  disabled={busy}
                  onClick={() => run(() => remove(category.id))}
                >
                  ✕
                </button>
              </li>
            ))}
          </ul>
          <form
            className="row"
            onSubmit={(event) => {
              event.preventDefault()
              void run(add)
            }}
          >
            <input
              aria-label={t('admin.newCategory')}
              placeholder={t('admin.newCategory')}
              maxLength={150}
              value={name}
              onChange={(event) => setName(event.target.value)}
            />
            <button type="submit" disabled={busy || !name.trim()}>
              {t('admin.add')}
            </button>
          </form>
        </>
      )}
    </Async>
  )
}

// ---------- Moderation ----------
function Quizzes() {
  const { t } = useTranslation()
  const client = useQueryClient()
  const { busy, error, run } = useAction()
  const [search, setSearch] = useState('')
  const quizzes = usePages<QuizFields>('admin-quizzes', '/admin/quizzes', search ? { search } : {})

  async function toggle(quiz: QuizFields) {
    await api('PATCH', `/admin/quizzes/${quiz.id}`, { is_hidden: !quiz.is_hidden })
    await client.invalidateQueries({ queryKey: ['admin-quizzes'] })
    void client.invalidateQueries({ queryKey: ['quizzes'] })
  }

  return (
    <>
      <input
        type="search"
        maxLength={100}
        aria-label={t('quiz.search')}
        placeholder={t('quiz.search')}
        value={search}
        onChange={(event) => setSearch(event.target.value)}
      />
      {error != null && <ErrorBox error={error} />}
      <List query={quizzes} empty={t('quiz.nothing')}>
        {(quiz) => (
          <div className="card row">
            <span className="grow">{quiz.title}</span>
            <button type="button" disabled={busy} onClick={() => run(() => toggle(quiz))}>
              {t(quiz.is_hidden ? 'admin.show' : 'admin.hide')}
            </button>
          </div>
        )}
      </List>
    </>
  )
}
