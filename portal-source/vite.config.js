import { defineConfig } from 'vite'
import { fileURLToPath } from 'node:url'

const previewHost = process.env.CODEX_PREVIEW_HOST
const allowedHosts = previewHost ? [previewHost] : []

export default defineConfig({
  root: 'site',
  publicDir: fileURLToPath(new URL('../public/portal/', import.meta.url)),
  base: '/portal/',
  server: { port: 3000, strictPort: true, allowedHosts },
  preview: { port: 3000, strictPort: true, allowedHosts },
  build: { outDir: '../dist', emptyOutDir: true, chunkSizeWarningLimit: 650 },
})
