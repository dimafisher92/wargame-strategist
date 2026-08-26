import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// База нужна для GitHub Pages: сайт живёт по адресу /<repo>/.
// Локально и на своём домене оставляем '/'.
const base = process.env.PUBLIC_BASE ?? '/'

// https://vite.dev/config/
export default defineConfig({
  base,
  plugins: [react()],
})
