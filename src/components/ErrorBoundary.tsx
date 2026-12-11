import { Component, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'

type Props = { fallback: ReactNode; children: ReactNode }

/** Shows `fallback` instead of a blank screen when something inside breaks. */
export class ErrorBoundary extends Component<Props, { failed: boolean }> {
  state = { failed: false }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  render() {
    return this.state.failed ? this.props.fallback : this.props.children
  }
}

/** A part of the app could not be loaded: usually a new version is out. */
export function Broken() {
  const { t } = useTranslation()
  return (
    <div className="error" role="alert">
      <p>{t('common.broken')}</p>
      <button type="button" onClick={() => window.location.reload()}>
        {t('common.reload')}
      </button>
    </div>
  )
}
