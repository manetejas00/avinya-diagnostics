import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Development: Vite serves the React app and proxies /api to the PHP dev server.
// Production: `npm run build` outputs static assets to dist/ which are copied to
// public_html/ alongside the PHP API at public_html/api/.
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    allowedHosts: ['.trycloudflare.com'],
    proxy: {
      '/api': {
        target: 'http://127.0.0.1:8000',
        changeOrigin: true,
      },
    },
  },
  build: {
    outDir: 'dist',
    emptyOutDir: true,
    sourcemap: false,
    rollupOptions: {
      output: {
        manualChunks: {
          'react-vendor': ['react', 'react-dom', 'react-router-dom', 'axios'],
          charts: ['recharts'],
        },
      },
    },
  },
});
