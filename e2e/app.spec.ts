import { readdirSync, readFileSync } from 'node:fs'
import { expect, test, type Page } from '@playwright/test'
import { parse } from 'yaml'
import { tokens } from '../src/core/answer'
import type { UnitSource } from '../src/content/schema'

const units = readdirSync('content/units').map((f) => parse(readFileSync(`content/units/${f}`, 'utf8')) as UnitSource)
const words = units.flatMap((u) => u.lessons).flatMap((l) => l.words)
const sentences = units.flatMap((u) => u.lessons).flatMap((l) => l.sentences)

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true })

async function solvePairs(page: Page) {
  for (const text of await page.locator('.column[lang=it] button').allTextContents()) {
    await button(page, text).click()
    await button(page, words.find((w) => w.it === text)!.de).click()
  }
  await button(page, 'Weiter').click()
}

async function solveTiles(page: Page) {
  const pool = await page.locator('.pool button').allTextContents()
  const lower = pool.map((t) => t.toLowerCase())
  const prompt = page.locator('.prompt .phrase')
  const german = (await prompt.count()) ? await prompt.textContent() : undefined
  const sentence = sentences.find(
    (s) => (german ? s.de === german : true) && tokens(s.it).every((t) => lower.includes(t.toLowerCase())),
  )!
  for (const token of tokens(sentence.it)) {
    await page.locator('.pool button:enabled').filter({ hasText: new RegExp(`^${token}$`, 'i') }).first().click()
  }
  await button(page, 'Prüfen').click()
  await expect(page.getByRole('heading', { name: 'Richtig', exact: true })).toBeVisible()
  await button(page, 'Weiter').click()
}

async function solveGap(page: Page) {
  const german = await page.locator('.prompt p').last().textContent()
  await button(page, sentences.find((s) => s.de === german)!.gap![0]!).click()
  await button(page, 'Prüfen').click()
  await button(page, 'Weiter').click()
}

/** Löst den aktuellen Schritt, liefert false nach dem Ende der Sitzung. */
async function solveStep(page: Page) {
  const heading = await page.locator('h1').textContent()
  if (await button(page, 'Verstanden').count()) await button(page, 'Verstanden').click()
  else if (heading === 'Neue Wörter') await button(page, 'Weiter').click()
  else if (heading === 'Finde die Paare') await solvePairs(page)
  else if (heading === 'Übersetze den Satz' || heading === 'Was hörst du?') await solveTiles(page)
  else if (heading === 'Was fehlt?') await solveGap(page)
  else if (heading === 'Hör zu und sprich nach') await button(page, 'Ging gut').click()
  else return false
  return true
}

const stored = {
  version: 1,
  cards: { 'conoscersi.ciao': { level: 4, due: '2020-01-01' }, 'conoscersi.s06': { level: 5, due: '2020-01-01' } },
  lessons: { 'conoscersi/1': '2020-01-01' },
  days: ['2020-01-01'],
}
const seed = (page: Page) =>
  page.addInitScript((json) => {
    if (!localStorage.getItem('miolingo.progress')) localStorage.setItem('miolingo.progress', json)
  }, JSON.stringify(stored))

test('erste Sitzung bis zum Ende', async ({ page }) => {
  await page.goto('')
  await button(page, 'Sitzung starten').click()
  while (await solveStep(page));
  await expect(page.getByRole('heading', { name: 'Ben fatto!' })).toBeVisible()
  await expect(page.getByText('11 von 11 Wörtern und Sätzen')).toBeVisible()

  await button(page, 'Fertig').click()
  await page.reload()
  await expect(page.getByText('Für heute geschafft')).toBeVisible()
  await expect(page.getByText('Kennenlernen, Lektion 2')).toBeVisible()
})

test('falsche Antworten kommen in derselben Sitzung wieder', async ({ page }) => {
  await page.goto('#/einheit/al-bar')
  await page.getByRole('button', { name: /Lektion 1/ }).click()
  await button(page, 'Weiter').click()
  await solvePairs(page)
  await button(page, 'Verstanden').click()

  const phrase = await page.locator('.phrase').textContent()
  await page.locator('.pool button').first().click()
  await button(page, 'Prüfen').click()
  await expect(page.getByRole('heading', { name: 'Noch nicht ganz' })).toBeVisible()
  await button(page, 'Weiter').click()

  let others = 0
  while (others < 10 && (await page.locator('.prompt').textContent()) !== phrase) {
    await solveStep(page)
    others++
  }
  expect(others).toBe(5)
  await solveStep(page)
  await expect(page.getByText('10 von 11 Wörtern und Sätzen')).toBeVisible()
})

test('platzierte Wörter lassen sich verschieben und entfernen', async ({ page }) => {
  // Feste Zeit bedeutet feste Wortauswahl.
  await page.clock.setFixedTime('2026-01-15T10:00:00')
  await page.goto('#/einheit/al-bar')
  await page.getByRole('button', { name: /Lektion 1/ }).click()
  await button(page, 'Weiter').click()
  await solvePairs(page)
  await button(page, 'Verstanden').click()

  // Genug Wörter für zwei Zeilen
  const placed = page.locator('.answer button')
  while (await page.locator('.pool button:enabled').count()) await page.locator('.pool button:enabled').first().click()
  const before = await placed.allTextContents()
  const center = async (index: number) => {
    // Nach dem Ablegen gleitet das Wort noch an seinen Platz.
    await placed.nth(index).evaluate((chip) => Promise.all(chip.getAnimations().map((a) => a.finished)))
    const box = (await placed.nth(index).boundingBox())!
    return { x: box.x + box.width / 2, y: box.y + box.height / 2 }
  }
  const drag = async (index: number, to: { x: number; y: number }) => {
    const from = await center(index)
    await page.mouse.move(from.x, from.y)
    await page.mouse.down()
    await page.mouse.move(to.x, to.y, { steps: 12 })
    await page.mouse.up()
  }

  // Jedes Wort nach vorn und zurück an seinen alten Platz
  const front = { x: 20, y: (await center(0)).y }
  for (let i = 1; i < before.length; i++) {
    const home = await center(i)
    await drag(i, front)
    await expect(placed).toHaveText([before[i]!, ...before.filter((_, k) => k !== i)])
    await drag(0, home)
    await expect(placed).toHaveText(before)
  }

  await placed.nth(1).press('ArrowLeft')
  await expect(placed).toHaveText([before[1]!, before[0]!, ...before.slice(2)])
  await placed.first().click()
  await expect(placed).toHaveText([before[0]!, ...before.slice(2)])
})

test('schreiben nach Gehör ohne Satzzeichen und Großschreibung', async ({ page }) => {
  await seed(page)
  await page.goto('')
  await button(page, 'Nur wiederholen').click()
  await button(page, 'ciao').click()
  await button(page, 'hallo, tschüss').click()
  await button(page, 'Weiter').click()
  await page.getByLabel('Deine Antwort').fill('buongiorno signora rossi')
  await button(page, 'Prüfen').click()
  await expect(page.getByRole('heading', { name: 'Richtig', exact: true })).toBeVisible()
})

test('Backup sichern, löschen und laden', async ({ page }) => {
  await seed(page)
  await page.addInitScript(() => Object.defineProperty(navigator, 'canShare', { value: undefined }))
  await page.goto('#/einstellungen')
  const download = page.waitForEvent('download')
  await button(page, 'Backup sichern').click()
  const file = await (await download).path()

  await button(page, 'Lernstand löschen').click()
  await button(page, 'Endgültig löschen').click()
  await expect(page.getByText('Erledigt.')).toBeVisible()
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('miolingo.progress')!).days)).toEqual([])

  await page.getByLabel('Backup laden').setInputFiles({ name: 'b.json', mimeType: 'application/json', buffer: readFileSync(file) })
  await button(page, 'Backup übernehmen').click()
  await expect.poll(() => page.evaluate(() => JSON.parse(localStorage.getItem('miolingo.progress')!).days)).toEqual(stored.days)
})

test('fremde Datei wird als Backup abgelehnt', async ({ page }) => {
  await page.goto('#/einstellungen')
  await page.getByLabel('Backup laden').setInputFiles({ name: 'x.json', mimeType: 'application/json', buffer: Buffer.from('{}') })
  await expect(page.getByText('kein MioLingo-Backup')).toBeVisible()
})

test('alles Nötige liegt für die Nutzung ohne Internet bereit', async ({ page }) => {
  await page.goto('')
  await page.evaluate(() => navigator.serviceWorker.ready.then(() => undefined))
  const cached = await page.evaluate(async () => {
    const names = await caches.keys()
    const keys = await Promise.all(names.map(async (n) => (await caches.open(n)).keys()))
    return keys.flat().map((r) => new URL(r.url).pathname)
  })
  expect(cached).toContain('/MioLingo/index.html')
  expect(cached.filter((path) => path.endsWith('.mp3'))).toHaveLength(words.length + sentences.length)
})

test('eigene Aufnahme beim Nachsprechen', async ({ page }) => {
  await page.addInitScript(() => {
    const track = { stop: () => document.documentElement.setAttribute('data-mic', 'aus') }
    Object.defineProperty(navigator, 'mediaDevices', { value: { getUserMedia: async () => ({ getTracks: () => [track] }) } })
    class FakeRecorder {
      state = 'inactive'
      mimeType = 'audio/mp4'
      ondataavailable?: (e: { data: Blob }) => void
      onstop?: () => void
      start() {
        this.state = 'recording'
      }
      stop() {
        this.state = 'inactive'
        this.ondataavailable?.({ data: new Blob(['x']) })
        this.onstop?.()
      }
    }
    Object.assign(window, { MediaRecorder: FakeRecorder })
  })
  await page.goto('')
  await button(page, 'Sitzung starten').click()
  while ((await page.locator('h1').textContent()) !== 'Hör zu und sprich nach') await solveStep(page)

  await button(page, 'Aufnehmen').click()
  await expect(button(page, 'Ging gut')).toBeDisabled()
  await button(page, 'Aufnahme beenden').click()
  await expect(button(page, 'Vergleichen')).toBeVisible()
  await expect(page.locator('html')).toHaveAttribute('data-mic', 'aus')
  await button(page, 'Ging gut').click()
  await expect(page.locator('h1')).not.toHaveText('Hör zu und sprich nach')
})

test('verweigertes Mikrofon blockiert die Übung nicht', async ({ page }) => {
  await page.addInitScript(() => {
    const getUserMedia = () => Promise.reject(new DOMException('', 'NotAllowedError'))
    Object.defineProperty(navigator, 'mediaDevices', { value: { getUserMedia } })
    Object.assign(window, { MediaRecorder: class {} })
  })
  await page.goto('')
  await button(page, 'Sitzung starten').click()
  while ((await page.locator('h1').textContent()) !== 'Hör zu und sprich nach') await solveStep(page)
  await button(page, 'Aufnehmen').click()
  await expect(page.getByText('Das Mikrofon ist nicht freigegeben')).toBeVisible()
  await expect(button(page, 'Ging gut')).toBeEnabled()
})

test('Testseite zeigt, was die Spracherkennung verstanden hat', async ({ page }) => {
  await page.addInitScript(() => {
    class FakeRecognition {
      onresult?: (e: unknown) => void
      start() {
        setTimeout(() => this.onresult?.({ results: [[{ transcript: 'ciao sono Mario', confidence: 0.8 }]] }), 50)
      }
      abort() {}
    }
    Object.assign(window, { SpeechRecognition: FakeRecognition, webkitSpeechRecognition: FakeRecognition })
  })
  await page.goto('#/spracherkennung')
  await button(page, 'Sprechen').click()
  await expect(page.getByText('Gehört: ciao sono Mario')).toBeVisible()
  await expect(page.locator('.unheard')).toHaveText(['Marco '])
})

test('Regel vor der Übung und Begründung danach', async ({ page }) => {
  await page.goto('#/einheit/famiglia')
  await page.getByRole('button', { name: /Lektion 5/ }).click()
  await button(page, 'Weiter').click()
  await solvePairs(page)
  await expect(page.getByRole('heading', { name: 'Hier und dort: questo, quello' })).toBeVisible()
  await button(page, 'Verstanden').click()

  while ((await page.locator('h1').textContent()) !== 'Was fehlt?') await solveStep(page)
  const german = await page.locator('.prompt p').last().textContent()
  const sentence = sentences.find((s) => s.de === german)!
  await button(page, sentence.gap![1]!).click()
  await button(page, 'Prüfen').click()
  await expect(page.locator('.why')).toHaveText(sentence.why!.replaceAll('*', ''))
  await page.locator('.feedback summary').click()
  await expect(page.locator('.feedback .examples')).toBeVisible()
})
