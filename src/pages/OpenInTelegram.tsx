import { useTranslation } from 'react-i18next'

export function OpenInTelegram() {
  const { t } = useTranslation()
  return (
    <main className="center">
      <h1>{t('telegram.title')}</h1>
      <p>{t('telegram.text')}</p>
    </main>
  )
}
