import { defineConfig, loadEnv } from 'vite'
import process from 'node:process'
import { portfolioSeo, resolveSeoConfig } from './scripts/seo.mjs'
import { resolveReleaseConfig } from './scripts/release-config.mjs'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import path from 'path'
import { fileURLToPath } from "url"


const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

export default defineConfig(({ mode, command }) => {
  const env = { ...loadEnv(mode, __dirname, ''), ...process.env };
  const release = resolveReleaseConfig(env, command);
  return {
  plugins: [react(), tailwindcss(), portfolioSeo(resolveSeoConfig(env, command))],
  define: { __PORTFOLIO_SHOW_NOTICE__: JSON.stringify(release.showNotice) },
  build: { manifest: true },
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  };
})
