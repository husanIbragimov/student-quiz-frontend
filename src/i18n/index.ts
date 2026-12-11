import i18next from 'i18next'
import { initReactI18next } from 'react-i18next'
import { ApiError } from '../api/client'
import en from './en.json'
import ru from './ru.json'
import uz from './uz.json'

void i18next.use(initReactI18next).init({
  resources: { uz: { translation: uz }, ru: { translation: ru }, en: { translation: en } },
  lng: 'uz',
  fallbackLng: 'uz',
  interpolation: { escapeValue: false }, // React escapes already
  initAsync: false,
})

/** What to tell the user about a failed request. */
export function errorText(error: unknown): string {
  const code = error instanceof ApiError ? error.code : 'unknown'
  return i18next.exists(`errors.${code}`) ? i18next.t(`errors.${code}`) : i18next.t('errors.unknown')
}

export default i18next
