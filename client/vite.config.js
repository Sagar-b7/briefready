import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

if (process.env.VERCEL === '1') {
  const origin = (process.env.VITE_API_ORIGIN || '').trim().replace(/\/+$/, '');
  if (!origin.startsWith('https://') || new URL(origin).origin !== origin) {
    throw new Error('Set VITE_API_ORIGIN to the HTTPS Render origin without /api, then redeploy.');
  }
}

export default defineConfig({
  plugins: [react()],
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
