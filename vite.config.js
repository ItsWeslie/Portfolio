import { defineConfig, loadEnv } from 'vite'
import process from 'node:process'
import { portfolioSeo, resolveSeoConfig } from './scripts/seo.mjs'
import { resolveReleaseConfig } from './scripts/release-config.mjs'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import path from 'path'
import { rmSync } from 'node:fs'
import { fileURLToPath } from "url"


const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

export default defineConfig(({ mode, command }) => {
  const env = { ...loadEnv(mode, __dirname, ''), ...process.env };
  const release = resolveReleaseConfig(env, command);
  return {
  plugins: [react(), tailwindcss(), portfolioSeo(resolveSeoConfig(env, command)), {
    name: 'public-resume-policy',
    writeBundle({ dir }) {
      if (dir && env.VITE_PORTFOLIO_DATA_MODE !== 'demo') rmSync(path.resolve(dir, 'Sam_Resume.pdf'), { force: true });
    },
  }],
  define: { __PORTFOLIO_SHOW_NOTICE__: JSON.stringify(release.showNotice) },
  build: { manifest: true },
  // Local same-origin requests preserve Spring Session cookies and avoid changing the public WesMind client.
  server: {
    proxy: {
      '^/api/v1/public(?:/|$)': {
        target: env.PORTFOLIO_DEV_PROXY_TARGET || env.STUDIO_DEV_PROXY_TARGET || 'http://localhost:8080',
        changeOrigin: false,
      },
      '^/api/v1/admin(?:/|$)': {
        target: env.STUDIO_DEV_PROXY_TARGET || 'http://localhost:8080',
        changeOrigin: false,
      },
    },
  },
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  };
})
