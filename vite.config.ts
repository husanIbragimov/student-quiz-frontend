import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

const backend = process.env.BACKEND_URL ?? 'http://localhost:8000'

export default defineConfig({
  plugins: [react()],
  server: {
    port: 3000,
    // The backend is served from the same address, so CORS is not needed.
    proxy: { '/api': backend, '/media': backend },
  },
})
