import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

const origin = (process.env.VITE_API_ORIGIN || '').trim().replace(/\/+$/, '');
if (process.env.VERCEL === '1') {
  if (!origin.startsWith('https://') || new URL(origin).origin !== origin) {
    throw new Error('Set VITE_API_ORIGIN to the HTTPS Render origin without /api, then redeploy.');
  }
}

export default defineConfig({
  plugins: [
    react(),
    {
      name: 'preload-analysis-health',
      apply: 'build',
      transformIndexHtml() {
        // Start Render as soon as the browser sees the HTML, before React runs.
        if (!origin) return [];
        return [{
          tag: 'link',
          injectTo: 'head-prepend',
          attrs: {
            rel: 'preload', as: 'fetch', crossorigin: 'anonymous',
            href: origin + '/api/health?scope=analysis',
          },
        }];
      },
    },
  ],
  server: {
    port: 5173,
    proxy: {
      '/api': {
        target: 'http://localhost:3001',
        changeOrigin: true,
      },
    },
  },
});
