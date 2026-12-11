import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'

const backend = process.env.BACKEND_URL ?? 'http://localhost:8000'

export default defineConfig({
  base: '/dashbot/', // every page of the Mini App lives under this path
  plugins: [react()],
  build: { target: ['es2022', 'safari15.4'] }, // phones that stopped getting updates
  test: { environment: 'jsdom', setupFiles: './src/test-setup.ts' },
  server: {
    port: 3000,
    allowedHosts: ['husan.2910.uz'],
    // The backend is served from the same address, so CORS is not needed.
    proxy: { '/api': backend, '/media': backend },
  },
})
