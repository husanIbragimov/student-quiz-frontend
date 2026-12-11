/** The parts of https://telegram.org/js/telegram-web-app.js we use. */
type WebApp = {
  ready(): void
  expand(): void
  isVersionAtLeast(version: string): boolean
  disableVerticalSwipes(): void
}

declare global {
  interface Window {
    Telegram?: { WebApp: WebApp }
  }
}

export function prepareTelegram(): void {
  const webApp = window.Telegram?.WebApp
  if (!webApp) return
  webApp.ready()
  webApp.expand()
  // Otherwise a swipe over the keyboard closes the whole app.
  if (webApp.isVersionAtLeast('7.7')) webApp.disableVerticalSwipes()
}
