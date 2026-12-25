import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'
import { defineConfig } from 'vitest/config'
import { parse } from 'yaml'

const yaml = {
  name: 'yaml',
  transform(source: string, id: string) {
    if (!id.endsWith('.yaml')) return
    return { code: `export default ${JSON.stringify(parse(source))}`, map: null, moduleType: 'js' as const }
  },
}

export default defineConfig({
  base: '/MioLingo/',
  plugins: [
    yaml,
    react(),
    VitePWA({
      registerType: 'prompt',
      manifest: {
        name: 'MioLingo',
        short_name: 'MioLingo',
        description: 'Jeden Tag ein bisschen Italienisch',
        lang: 'de',
        display: 'standalone',
        orientation: 'portrait',
        background_color: '#075930',
        theme_color: '#075930',
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,woff2,png,mp3}'],
      },
    }),
  ],
  test: { include: ['src/**/*.test.ts'] },
})
