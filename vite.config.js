import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

// VITE_BASE lets the site live in a sub-folder (GitHub Pages: /repo-name/). Default '/' (Firebase Hosting).
const base = process.env.VITE_BASE || '/'

export default defineConfig({
  base,
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['favicon.png', 'img/apple-touch-icon.png'],
      manifest: {
        name: 'Satish Art – Election Materials',
        short_name: 'Satish Art',
        description: 'Election caps, flags, sarees, banners and more — order online. Kedgaon, Pune. Since 1991.',
        theme_color: '#07140b',
        background_color: '#07140b',
        display: 'standalone',
        start_url: base,
        scope: base,
        lang: 'en-IN',
        categories: ['shopping', 'business'],
        icons: [
          { src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icons/maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
        shortcuts: [
          { name: 'Products', url: `${base}products` },
          { name: 'Track order', url: `${base}track` },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,woff2,webp,png,svg}'],
        globIgnores: ['**/video/**', '**/*.woff', '**/AdminApp-*', '**/pdf-*', '**/Charts-*'],
        maximumFileSizeToCacheInBytes: 3 * 1024 * 1024,
        navigateFallback: `${base}index.html`,
        navigateFallbackDenylist: [/^\/__/, /^\/api/],
        runtimeCaching: [
          {
            urlPattern: ({ url }) => url.hostname.includes('firebasestorage.googleapis.com'),
            handler: 'CacheFirst',
            options: { cacheName: 'product-images', expiration: { maxEntries: 200, maxAgeSeconds: 60 * 60 * 24 * 30 } },
          },
          {
            urlPattern: ({ url }) => url.pathname.includes('/img/') || url.pathname.endsWith('.jpg'),
            handler: 'StaleWhileRevalidate',
            options: { cacheName: 'site-images' },
          },
        ],
      },
    }),
  ],
  build: {
    chunkSizeWarningLimit: 1500,
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('node_modules/three') || id.includes('@react-three') || id.includes('postprocessing')) return 'three'
          if (id.includes('node_modules/firebase') || id.includes('node_modules/@firebase')) return 'firebase'
          if (id.includes('jspdf') || id.includes('html2canvas') || id.includes('canvg') || id.includes('dompurify')) return 'pdf'
        },
      },
    },
  },
})
