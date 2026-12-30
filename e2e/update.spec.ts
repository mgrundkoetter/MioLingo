import { readFile } from 'node:fs/promises'
import { createServer, type Server } from 'node:http'
import type { AddressInfo } from 'node:net'
import { extname } from 'node:path'
import { expect, type Page } from '@playwright/test'
import { button } from './solve'
import { test } from './test'

const TYPES: Record<string, string> = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json' }

const progress = {
  version: 1,
  cards: {},
  lessons: { 'conoscersi/1': '2020-01-01', 'conoscersi/2': '2020-01-01', 'conoscersi/3': '2020-01-01' },
  days: ['2020-01-01'],
}

let server: Server
let version = 1

/** Ein eigener Server, der eine neue Version veröffentlichen kann, ohne die anderen Tests zu stören. */
test.beforeAll(async () => {
  server = createServer(async (request, response) => {
    const path = new URL(request.url!, 'http://localhost').pathname.replace('/MioLingo/', '').replace(/(^|\/)$/, '$1index.html')
    try {
      const body = await readFile(`dist/${path}`)
      response.setHeader('Content-Type', TYPES[extname(path)] ?? 'application/octet-stream')
      response.end(path === 'it/sw.js' ? `${body.toString()}\n// ${version}` : body)
    } catch {
      response.writeHead(404).end()
    }
  })
  await new Promise<void>((done) => server.listen(0, done))
})
test.afterAll(() => server.close())

const mark = (page: Page) => page.evaluate(() => void Object.assign(window, { marked: true }))
const isMarked = (page: Page) => page.evaluate(() => 'marked' in window).catch(() => true)

test('eine neue Version unterbricht keine Übung', async ({ page: playing, context }) => {
  await context.addInitScript((json) => localStorage.setItem('miolingo.progress', json), JSON.stringify(progress))
  const url = `http://localhost:${(server.address() as AddressInfo).port}/MioLingo/it/`
  await playing.goto(url)
  await playing.evaluate(() => navigator.serviceWorker.ready.then(() => undefined))
  await playing.reload()
  await expect.poll(() => playing.evaluate(() => !!navigator.serviceWorker.controller)).toBe(true)

  const home = await context.newPage()
  await home.goto(url)
  await expect(button(home, 'Los geht’s')).toBeVisible()
  await button(playing, 'Los geht’s').click()
  await mark(playing)
  await mark(home)

  const update = (page: Page) => page.evaluate(() => navigator.serviceWorker.getRegistration().then((r) => r!.update()).then(() => undefined))
  version++
  await update(playing)

  // Auf der Startseite lädt die neue Version, im Sprint läuft die Uhr weiter.
  await expect.poll(() => isMarked(home)).toBe(false)
  await playing.waitForTimeout(1000)
  expect(await isMarked(playing)).toBe(true)
  await expect(playing.getByRole('heading', { name: 'Paare-Sprint' })).toBeVisible()

  await playing.getByRole('button', { name: 'Beenden' }).click()
  await expect.poll(() => isMarked(playing)).toBe(false)
  await expect(button(playing, 'Los geht’s')).toBeVisible()
})
