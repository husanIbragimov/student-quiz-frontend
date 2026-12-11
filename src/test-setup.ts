import './i18n'
import { cleanup } from '@testing-library/react'
import { afterEach, vi } from 'vitest'

window.scrollTo = () => {} // jsdom has none

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})
