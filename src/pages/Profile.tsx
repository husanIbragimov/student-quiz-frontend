import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import { useMe, useUpdateMe } from '../api/hooks'
import { Async, ErrorBox, Segments, useAction } from '../components/ui'
import { share } from '../telegram/telegram'

export function Profile() {
  const { t } = useTranslation()
  const me = useMe()
  const update = useUpdateMe()
  const { error, run } = useAction()
  const [copied, setCopied] = useState(false)

  return (
    <Async query={me}>
      {(user) => (
        <>
          <h1>{user.full_name || t('tabs.profile')}</h1>
          {error != null && <ErrorBox error={error} />}

          <h2>{t('profile.language')}</h2>
          <Segments
            label={t('profile.language')}
            value={user.language}
            options={[
              ['uz', 'O‘zbekcha'],
              ['ru', 'Русский'],
              ['en', 'English'],
            ]}
            onChange={(language) => run(() => update({ language }))}
          />

          <h2>{t('profile.theme')}</h2>
          <Segments
            label={t('profile.theme')}
            value={user.theme}
            options={[
              ['system', t('profile.system')],
              ['light', t('profile.light')],
              ['dark', t('profile.dark')],
            ]}
            onChange={(theme) => run(() => update({ theme }))}
          />

          <h2>{t('profile.invite')}</h2>
          <p className="muted">{t('profile.invited', { n: user.referral_count })}</p>
          <div className="row stretch">
            <button
              type="button"
              onClick={() =>
                run(async () => {
                  await navigator.clipboard.writeText(user.referral_link)
                  setCopied(true)
                })
              }
            >
              {t(copied ? 'common.copied' : 'common.copy')}
            </button>
            <button
              type="button"
              className="primary"
              onClick={() => share(user.referral_link, t('profile.inviteText'))}
            >
              {t('common.share')}
            </button>
          </div>

          <ul className="list menu">
            {(['guide', 'terms', 'privacy'] as const).map((kind) => (
              <li key={kind}>
                <Link to={`/content/${kind}`} className="card">
                  {t(`profile.${kind}`)}
                </Link>
              </li>
            ))}
            {user.is_superuser && (
              <li>
                <Link to="/admin" className="card">
                  {t('profile.admin')}
                </Link>
              </li>
            )}
          </ul>
        </>
      )}
    </Async>
  )
}
