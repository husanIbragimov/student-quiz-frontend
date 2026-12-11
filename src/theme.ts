import { useEffect } from 'react'
import type { Theme } from './api/types'
import { webApp } from './telegram/telegram'

const darkSystem = () => window.matchMedia?.('(prefers-color-scheme: dark)').matches ?? false

export function resolveTheme(theme: Theme): 'light' | 'dark' {
  if (theme !== 'system') return theme
  const app = webApp()
  if (app?.initData) return app.colorScheme
  return darkSystem() ? 'dark' : 'light'
}

export function applyTheme(theme: Theme): void {
  const resolved = resolveTheme(theme)
  document.documentElement.dataset.theme = resolved
  document.body.setAttribute('theme', resolved) // MathLive reads this one
  const app = webApp()
  const color = resolved === 'dark' ? '#000000' : '#f2f2f7'
  if (app?.initData && app.isVersionAtLeast('6.9')) {
    app.setHeaderColor(color)
    app.setBackgroundColor(color)
  }
}

export function useTheme(theme: Theme): void {
  useEffect(() => {
    const apply = () => applyTheme(theme)
    apply()
    webApp()?.onEvent('themeChanged', apply)
    return () => webApp()?.offEvent('themeChanged', apply)
  }, [theme])
}
