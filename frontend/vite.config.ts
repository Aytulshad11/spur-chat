import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'path';

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      // Matches tsconfig.json paths — Vite must agree with TypeScript
      '@': path.resolve(__dirname, './src'),
    },
  },
  server: {
    port: 5173,
    proxy: {
      // All /api requests are proxied to the backend in development.
      // This eliminates CORS entirely for local development — no CORS headers
      // needed on the backend, no VITE_API_URL env var required.
      // In production a reverse proxy (nginx / ALB) handles the same routing.
      '/api': {
        target: 'http://localhost:3000',
        changeOrigin: true,
      },
    },
  },
});
