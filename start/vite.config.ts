import { VitePWA } from 'vite-plugin-pwa'
import { defineConfig } from 'vite'

const color = '#153a99'

/** Startseite und Manifest der gemeinsamen App. Die Sprachen bauen danach in Unterordner von `dist`. */
export default defineConfig({
  root: import.meta.dirname,
  base: '/MioLingo/',
  server: { fs: { allow: ['..'] } },
  build: { outDir: '../dist', emptyOutDir: true },
  plugins: [
    VitePWA({
      registerType: 'prompt',
      injectRegister: false,
      manifest: {
        name: 'MioLingo',
        short_name: 'MioLingo',
        description: 'Jeden Tag ein bisschen Italienisch, Englisch, Französisch oder Spanisch',
        lang: 'de',
        display: 'standalone',
        orientation: 'any',
        background_color: color,
        theme_color: color,
        icons: [
          { src: 'fliese-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'fliese-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'fliese-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html}', '**/manrope-latin-wght*.woff2'],

        // Die Adressen darunter gehören den Service Workern der Sprachen.
        navigateFallback: null,

        // Workbox hielte auch die Speicher der Sprachen für veraltet, weil ihre Namen die Adresse der Startseite enthalten.
        cleanupOutdatedCaches: false,
      },
    }),
  ],
})
