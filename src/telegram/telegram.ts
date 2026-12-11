/** The parts of https://telegram.org/js/telegram-web-app.js we use. */
type WebApp = {
  initData: string
  initDataUnsafe: { start_param?: string }
  colorScheme: 'light' | 'dark'
  ready(): void
  expand(): void
  isVersionAtLeast(version: string): boolean
  disableVerticalSwipes(): void
  enableClosingConfirmation(): void
  disableClosingConfirmation(): void
  openTelegramLink(url: string): void
  showConfirm(message: string, callback: (ok: boolean) => void): void
  setHeaderColor(color: string): void
  setBackgroundColor(color: string): void
  onEvent(event: 'themeChanged', handler: () => void): void
  offEvent(event: 'themeChanged', handler: () => void): void
  BackButton: {
    show(): void
    hide(): void
    onClick(handler: () => void): void
    offClick(handler: () => void): void
  }
}

declare global {
  interface Window {
    Telegram?: { WebApp: WebApp }
  }
}

export function webApp(): WebApp | undefined {
  return window.Telegram?.WebApp
}

/** Empty outside Telegram. */
export function initData(): string {
  return webApp()?.initData ?? ''
}

export function prepareTelegram(): void {
  const app = webApp()
  if (!app) return
  app.ready()
  app.expand()
  // Otherwise a swipe over the keyboard closes the whole app.
  if (app.isVersionAtLeast('7.7')) app.disableVerticalSwipes()
}

export function confirm(message: string): Promise<boolean> {
  const app = webApp()
  if (!app?.initData || !app.isVersionAtLeast('6.2')) {
    return Promise.resolve(window.confirm(message))
  }
  return new Promise((resolve) => app.showConfirm(message, resolve))
}

/** Whether Telegram asks before closing the app. */
export function confirmClosing(ask: boolean): void {
  const app = webApp()
  if (!app?.initData || !app.isVersionAtLeast('6.2')) return
  if (ask) app.enableClosingConfirmation()
  else app.disableClosingConfirmation()
}

/** Opens Telegram's "choose a chat" window. */
export function share(url: string, text: string): void {
  const link = `https://t.me/share/url?url=${encodeURIComponent(url)}&text=${encodeURIComponent(text)}`
  const app = webApp()
  if (app?.initData) app.openTelegramLink(link)
  else window.open(link, '_blank')
}
