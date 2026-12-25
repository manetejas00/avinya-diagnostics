import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Default public URL used when SITE_URL / VITE_SITE_URL is not provided.
// See README "Public links" and scripts/generate-seo.mjs.
const DEFAULT_SITE_URL = 'https://ethernet-guests-geographic-montreal.trycloudflare.com';

// Development: Vite serves the React app and proxies /api to the PHP dev server.
// Production: `npm run build` outputs static assets to dist/ which are copied to
// public_html/ alongside the PHP API at public_html/api/.
export default defineConfig(() => {
  const siteUrl = String(process.env.SITE_URL || process.env.VITE_SITE_URL || DEFAULT_SITE_URL)
    .trim()
    .replace(/\/+$/, '');

  return {
    plugins: [
      react(),
      {
        name: 'seo-site-url',
        transformIndexHtml(html) {
          return html.replaceAll('__SITE_URL__', siteUrl);
        },
      },
    ],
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
  };
});
