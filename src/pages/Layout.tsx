import { useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router'
import { discardUnsaved, hasUnsaved } from '../components/ui'
import { handleBack } from '../telegram/back'
import { confirm, webApp } from '../telegram/telegram'

const TABS = [
  ['/', 'tabs.global', 'M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zm5 12 5 5'],
  ['/my', 'tabs.my', 'M5 3h14v18H5zM9 8h6M9 12h6M9 16h4'],
  ['/history', 'tabs.history', 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zm0 4v5l3 3'],
  ['/profile', 'tabs.profile', 'M12 4a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM4 21c1-9 15-9 16 0'],
] as const

export function Layout() {
  const { t } = useTranslation()
  const { pathname } = useLocation()
  const isTab = TABS.some(([path]) => path === pathname)
  useBackButton(!isTab)
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])

  return (
    <>
      <main className={isTab ? 'with-tabs' : ''}>
        <Outlet />
      </main>
      {isTab && (
        <nav className="tabs">
          {TABS.map(([path, label, icon]) => (
            <NavLink key={path} to={path} end>
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d={icon} />
              </svg>
              {t(label)}
            </NavLink>
          ))}
        </nav>
      )}
    </>
  )
}

/** Telegram's own back button in the header. */
function useBackButton(visible: boolean) {
  const { t } = useTranslation()
  const navigate = useNavigate()
  useEffect(() => {
    const app = webApp()
    if (!visible || !app?.initData || !app.isVersionAtLeast('6.1')) return
    const back = async () => {
      if (handleBack()) return
      if (hasUnsaved()) {
        if (!(await confirm(t('common.unsaved')))) return
        discardUnsaved()
      }
      if (window.history.state?.idx > 0) navigate(-1)
      else navigate('/', { replace: true })
    }
    app.BackButton.onClick(back)
    app.BackButton.show()
    return () => {
      app.BackButton.offClick(back)
      app.BackButton.hide()
    }
  }, [visible, navigate, t])
}
