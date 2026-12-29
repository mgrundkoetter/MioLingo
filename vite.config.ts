import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { readdirSync, readFileSync } from 'node:fs'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'
import { defineConfig } from 'vitest/config'
import { appOf, code, languages, packDir, parseContent } from './tools/pack.mjs'

const app = appOf()
const pack = packDir()

/** Andere Sprachen unterhalb der eigenen Adresse haben ihren eigenen Service Worker. */
const nested = languages.map((language) => appOf(language).path).filter((path) => path !== app.path && path.startsWith(app.path))

/** Zählt von selbst weiter, zum Beispiel 2026.12.28-38e040e. */
const version = execFileSync('git', ['log', '-1', '--format=%cd-%h', '--date=format:%Y.%m.%d', '--abbrev=7'], { encoding: 'utf8' }).trim()

const yaml = {
  name: 'yaml',
  transform(source: string, id: string) {
    if (!id.endsWith('.yaml')) return
    return { code: `export default ${JSON.stringify(parseContent(source))}`, map: null, moduleType: 'js' as const }
  },
}

/** Neue Aufnahmen bekommen dadurch eine neue Adresse und verdrängen alte aus dem Speicher. */
const audioVersions = {
  name: 'audio-versions',
  resolveId: (id: string) => (id === 'virtual:audio-versions' ? `\0${id}` : undefined),
  load(id: string) {
    if (id !== '\0virtual:audio-versions') return
    const entries = readdirSync(`${pack}public/audio`)
      .filter((file) => file.endsWith('.mp3'))
      .map((file) => [file.slice(0, -4), createHash('md5').update(readFileSync(`${pack}public/audio/${file}`)).digest('hex').slice(0, 8)])
    return `export default ${JSON.stringify(Object.fromEntries(entries))}`
  },
}

const page = {
  name: 'page',
  transformIndexHtml: (html: string) => html.replaceAll('%NAME%', app.name).replaceAll('%DESCRIPTION%', app.description).replaceAll('%COLOR%', app.color),
}

export default defineConfig({
  base: app.path,
  define: { __VERSION__: JSON.stringify(version) },
  publicDir: `${pack}public`,
  resolve: { alias: { '#sprache': pack.slice(0, -1) } },
  build: { outDir: code === 'it' ? 'dist' : `dist/${code}` },
  plugins: [
    yaml,
    page,
    audioVersions,
    react(),
    VitePWA({
      registerType: 'prompt',
      manifest: {
        name: app.name,
        short_name: app.name,
        description: app.description,
        lang: 'de',
        display: 'standalone',
        orientation: 'any',
        background_color: app.color,
        theme_color: app.color,
        icons: [
          { src: 'fliese-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'fliese-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'fliese-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,woff2,png,svg}'],

        // Lädt nur, wer die Bewertung der Aussprache einschaltet.
        globIgnores: ['**/ort-wasm*'],
        navigateFallbackDenylist: nested.map((path) => new RegExp(`^${path}`)),
      },
    }),
  ],
  worker: { format: 'es' },
  test: { include: ['src/**/*.test.ts', 'rangliste/*.test.ts', `sprachen/${code}/*.test.ts`] },
})
