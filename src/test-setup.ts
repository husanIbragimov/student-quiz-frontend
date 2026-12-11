import './i18n'
import { cleanup } from '@testing-library/react'
import { afterEach, vi } from 'vitest'

// jsdom has none. New Chrome returns a promise here, which an effect must not pass to React.
window.scrollTo = (() => Promise.resolve()) as typeof window.scrollTo

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
  localStorage.clear()
  delete window.Telegram
})
