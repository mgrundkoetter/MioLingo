import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { readdirSync, readFileSync, writeFileSync } from 'node:fs'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'
import { defineConfig } from 'vitest/config'
import { appOf, code, packDir, parseContent } from './tools/pack.mjs'

const app = appOf()
const pack = packDir()

/** Zählt von selbst weiter, zum Beispiel 2026.12.28-38e040e. */
const version = execFileSync('git', ['log', '-1', '--format=%cd-%h', '--date=format:%Y.%m.%d', '--abbrev=7'], { encoding: 'utf8' }).trim()

const yaml = {
  name: 'yaml',
  transform(source: string, id: string) {
    if (!id.endsWith('.yaml')) return
    return { code: `export default ${JSON.stringify(parseContent(source))}`, map: null, moduleType: 'js' as const }
  },
}

const clips = () =>
  readdirSync(`${pack}public/audio`)
    .filter((file) => file.endsWith('.mp3'))
    .map((file) => {
      const data = readFileSync(`${pack}public/audio/${file}`)
      return { name: file.slice(0, -4), version: createHash('md5').update(data).digest('hex').slice(0, 8), size: data.length }
    })

/** Neue Aufnahmen bekommen dadurch eine neue Adresse und verdrängen alte aus dem Speicher. */
const audioVersions = {
  name: 'audio-versions',
  resolveId: (id: string) => (id === 'virtual:audio-versions' ? `\0${id}` : undefined),
  load(id: string) {
    if (id !== '\0virtual:audio-versions') return
    return `export default ${JSON.stringify(Object.fromEntries(clips().map(({ name, version }) => [name, version])))}`
  },
}

/** Manifest und Symbol kommen von der Startseite, damit aus jeder Sprache dieselbe App installiert wird. */
const page = {
  name: 'page',
  transformIndexHtml: (html: string) => ({
    html: html.replaceAll('%NAME%', app.name).replaceAll('%DESCRIPTION%', app.description).replaceAll('%COLOR%', app.color),
    tags: [
      { tag: 'link', attrs: { rel: 'manifest', href: '/MioLingo/manifest.webmanifest' } },
      { tag: 'link', attrs: { rel: 'apple-touch-icon', href: '/MioLingo/fliese-180.png' } },
    ],
  }),
}

/** Nennt alle Dateien der Sprache mit ihrer Größe. Damit lädt eine andere Sprache oder die Startseite sie samt Aufnahmen und zeigt den Fortschritt. */
function listFiles(manifest: { url: string; size: number }[]) {
  const pages = Object.fromEntries(manifest.map(({ url, size }) => [url, size]))
  const audio = Object.fromEntries(clips().map(({ name, version, size }) => [`audio/${name}.mp3?v=${version}`, size]))
  writeFileSync(`dist/${code}/dateien.json`, JSON.stringify({ pages, clips: audio }))
}

export default defineConfig({
  base: app.path,
  define: { __VERSION__: JSON.stringify(version) },
  publicDir: `${pack}public`,
  resolve: { alias: { '#sprache': pack.slice(0, -1) } },
  build: { outDir: `dist/${code}` },
  plugins: [
    yaml,
    page,
    audioVersions,
    react(),
    VitePWA({
      registerType: 'prompt',
      manifest: false,
      workbox: {
        globPatterns: ['**/*.{js,css,html,woff2,png,svg}'],

        // Lädt nur, wer die Bewertung der Aussprache einschaltet.
        globIgnores: ['**/ort-wasm*'],
        manifestTransforms: [
          (manifest) => {
            listFiles(manifest)
            return { manifest }
          },
        ],
      },
    }),
  ],
  worker: { format: 'es' },
  test: { include: ['src/**/*.test.ts', 'rangliste/*.test.ts', `sprachen/${code}/*.test.ts`] },
})
