import { createHash } from 'node:crypto'
import { readdirSync, readFileSync } from 'node:fs'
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

/** Neue Aufnahmen bekommen dadurch eine neue Adresse und verdrängen alte aus dem Speicher. */
const audioVersions = {
  name: 'audio-versions',
  resolveId: (id: string) => (id === 'virtual:audio-versions' ? `\0${id}` : undefined),
  load(id: string) {
    if (id !== '\0virtual:audio-versions') return
    const entries = readdirSync('public/audio')
      .filter((file) => file.endsWith('.mp3'))
      .map((file) => [file.slice(0, -4), createHash('md5').update(readFileSync(`public/audio/${file}`)).digest('hex').slice(0, 8)])
    return `export default ${JSON.stringify(Object.fromEntries(entries))}`
  },
}

export default defineConfig({
  base: '/MioLingo/',
  plugins: [
    yaml,
    audioVersions,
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
        background_color: '#153a99',
        theme_color: '#153a99',
        icons: [
          { src: 'fliese-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'fliese-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'fliese-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,woff2,png,svg}'],

        // Das Sprachmodell lädt nur, wer es benutzt.
        globIgnores: ['**/pronunciation*', '**/ort-wasm*'],
      },
    }),
  ],
  worker: { format: 'es' },
  test: { include: ['src/**/*.test.ts'] },
})
