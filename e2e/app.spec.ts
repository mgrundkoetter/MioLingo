import { readdirSync, readFileSync } from 'node:fs'
import { expect, type Locator, type Page } from '@playwright/test'
import { parse } from 'yaml'
import { button, solver } from './solve'
import { packDir, readContent } from '../tools/pack.mjs'
import { tokens } from '../src/core/tokens'
import type { ExamSource } from '../src/content/schema'
import { test } from './test'

const { units, words, sentences, answerTiles, answerGap, solvePairs, solveStep } = solver('it')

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

test('„Weiter“ geht trotz Rückstand auf dem Weg voran', async ({ page }) => {
  test.slow()
  const cards = Object.fromEntries(units[0]!.lessons.flatMap((l) => [...l.words, ...l.sentences]).map((i) => [`conoscersi.${i.id}`, { level: 1, due: '2020-01-01' }]))
  await seedWith(page, { ...stored, cards })
  await page.goto('')
  await expect(page.locator('.trail .done')).toHaveCount(1)
  await expect(button(page, 'Üben')).toBeVisible()
  await button(page, 'Weiter').click()
  while (await solveStep(page));
  await button(page, 'Fertig').click()
  await expect(page.locator('.trail .done')).toHaveCount(2)
  await expect(page.getByText('Kennenlernen, Lektion 3')).toBeVisible()
  await expect(page.locator('.next .picture')).toHaveAccessibleName('Bild mit 5 von 24 Fliesen')

  await button(page, 'Üben').click()
  while (await solveStep(page));
  await expect(page.getByText('Eine neue Fliese, noch 18')).toBeVisible()
  await button(page, 'Fertig').click()
  await expect(page.locator('.trail .done')).toHaveCount(2)
  await expect(page.locator('.next .picture')).toHaveAccessibleName('Bild mit 6 von 24 Fliesen')
})

test('falsche Antworten kommen in derselben Sitzung wieder', async ({ page }) => {
  await page.goto('#/einheit/al-bar')
  await page.getByRole('button', { name: /Lektion 1/ }).click()
  await button(page, 'Weiter').click()
  await solvePairs(page)
  await button(page, 'Gleich zur Regel').click()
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

/** Öffnet den ersten Satzbau und liefert Helfer zum Ziehen. */
async function openTiles(page: Page) {
  // Feste Zeit bedeutet feste Wortauswahl.
  await page.clock.setFixedTime('2026-01-15T10:00:00')
  await page.goto('#/einheit/al-bar')
  await page.getByRole('button', { name: /Lektion 1/ }).click()
  await button(page, 'Weiter').click()
  await solvePairs(page)
  await button(page, 'Gleich zur Regel').click()
  await button(page, 'Verstanden').click()

  const center = async (chip: Locator) => {
    // Nach dem Ablegen gleitet das Wort noch an seinen Platz.
    await chip.evaluate((element) => Promise.all(element.getAnimations().map((a) => a.finished)))
    const box = (await chip.boundingBox())!
    return { x: box.x + box.width / 2, y: box.y + box.height / 2 }
  }
  const drag = async (chip: Locator, to: { x: number; y: number }) => {
    const from = await center(chip)
    await page.mouse.move(from.x, from.y)
    await page.mouse.down()
    await page.mouse.move(to.x, to.y, { steps: 12 })
    await page.mouse.up()
  }
  return { center, drag, placed: page.locator('.answer button'), pool: page.locator('.pool button') }
}

test('Wörter lassen sich zwischen Auswahl und Antwort ziehen', async ({ page }) => {
  const { center, drag, placed, pool } = await openTiles(page)
  const [first, second, third] = await pool.allTextContents()
  const line = (await page.locator('.answer').boundingBox())!
  const front = { x: line.x + 4, y: line.y + 24 }
  const home = await center(pool.first())

  await drag(pool.nth(0), front)
  await drag(pool.nth(1), front)
  await expect(placed).toHaveText([second!, first!])
  await expect(pool.nth(0)).toBeDisabled()
  await drag(pool.nth(2), { x: line.x + line.width - 10, y: line.y + 24 })
  await expect(placed).toHaveText([second!, first!, third!])

  await drag(placed.nth(1), home)
  await expect(placed).toHaveText([second!, third!])
  await expect(pool.nth(0)).toBeEnabled()

  // Neben der Antwort losgelassen ändert sich nichts, danach geht Antippen weiter.
  await drag(pool.nth(0), { x: home.x + 60, y: home.y + 40 })
  await expect(placed).toHaveText([second!, third!])
  await pool.nth(0).click()
  await expect(placed).toHaveText([second!, third!, first!])
})

test('die Auswahl bleibt stehen, während der Satz wächst', async ({ page }) => {
  const { placed, pool } = await openTiles(page)
  const top = async () => (await page.locator('.pool').boundingBox())!.y
  const before = await top()
  const count = await pool.count()
  for (let i = 0; i < count; i++) {
    await pool.nth(i).click()
    expect(await top()).toBe(before)
  }
  await expect(placed).toHaveCount(count)
})

test('platzierte Wörter lassen sich verschieben und entfernen', async ({ page }) => {
  const { center, drag, placed } = await openTiles(page)

  // Genug Wörter für zwei Zeilen
  while (await page.locator('.pool button:enabled').count()) await page.locator('.pool button:enabled').first().click()
  const before = await placed.allTextContents()

  // Jedes Wort nach vorn und zurück an seinen alten Platz
  const front = { x: 20, y: (await center(placed.first())).y }
  for (let i = 1; i < before.length; i++) {
    const home = await center(placed.nth(i))
    await drag(placed.nth(i), front)
    await expect(placed).toHaveText([before[i]!, ...before.filter((_, k) => k !== i)])
    await drag(placed.first(), home)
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
  await button(page, 'Üben').click()
  await solveStep(page)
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
  await expect(button(page, 'Abbrechen')).toBeInViewport()
  await button(page, 'Endgültig löschen').click()
  await expect(page.getByText('Erledigt.')).toBeInViewport()
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('miolingo.progress')!).days)).toEqual([])

  await page.getByLabel('Backup laden').setInputFiles({ name: 'b.json', mimeType: 'application/json', buffer: readFileSync(file) })
  await expect(button(page, 'Abbrechen')).toBeInViewport()
  await expect(page.getByRole('heading', { level: 1 }).or(button(page, 'Backup übernehmen')).or(button(page, 'Backup sichern'))).toHaveText(['Einstellungen', 'Backup übernehmen', 'Backup sichern'])
  await button(page, 'Backup übernehmen').click()
  await expect.poll(() => page.evaluate(() => JSON.parse(localStorage.getItem('miolingo.progress')!).days)).toEqual(stored.days)
})

test('fremde Datei wird als Backup abgelehnt', async ({ page }) => {
  await page.goto('#/einstellungen')
  await page.getByLabel('Backup laden').setInputFiles({ name: 'x.json', mimeType: 'application/json', buffer: Buffer.from('{}') })
  await expect(page.getByText('kein Backup dieser App')).toBeVisible()
})

test.describe('Offline', () => {
  test.use({ keepAudio: true })

  test('alles Nötige liegt für die Nutzung ohne Internet bereit', async ({ page }) => {
    test.setTimeout(90_000)
    await page.goto('')
    await page.evaluate(() => navigator.serviceWorker.ready.then(() => undefined))
    const cached = () =>
      page.evaluate(async () => {
        const names = await caches.keys()
        const keys = await Promise.all(names.map(async (n) => (await caches.open(n)).keys()))
        return keys.flat().map((r) => new URL(r.url).pathname)
      })
    expect(await cached()).toContain('/MioLingo/it/index.html')

    const clips = readdirSync(`${packDir('it')}public/audio`).filter((file) => file.endsWith('.mp3'))
    await expect.poll(async () => (await cached()).filter((path) => path.endsWith('.mp3')).length, { timeout: 75_000 }).toBe(clips.length)
  })
})

const fakeMicrophone = (page: Page) =>
  page.addInitScript(() => {
    const root = { setAttribute: (name: string, value: string) => document.documentElement.setAttribute(name, value), getAttribute: (name: string) => document.documentElement.getAttribute(name) }
    const track = { readyState: 'live', muted: false, stop: () => root.setAttribute('data-mic', 'aus') }
    const getUserMedia = async () => {
      root.setAttribute('data-mic', 'an')
      root.setAttribute('data-asked', `${Number(root.getAttribute('data-asked')) + 1}`)
      return { getTracks: () => [track] }
    }
    Object.defineProperty(navigator, 'mediaDevices', { value: { getUserMedia } })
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

test('eigene Aufnahme beim Nachsprechen', async ({ page }) => {
  await fakeMicrophone(page)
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

/** Das erste Wort klingt undeutlich, alle weiteren klar. */
async function fakeAssessment(page: Page) {
  await fakeMicrophone(page)
  await page.addInitScript(() => {
    localStorage.setItem('miolingo.aussprache', 'an')
    class FakeAudioContext {
      decodeAudioData = async () => ({ getChannelData: () => new Float32Array(16_000).fill(0.2) })
    }
    class FakeWorker {
      onmessage?: (e: { data: unknown }) => void
      postMessage({ id, text }: { id: number; text?: string }) {
        const words = (text?.split(' ') ?? []).map((word, i) => ({ word, score: i ? 0 : -4 }))
        setTimeout(() => this.onmessage?.({ data: { id, words } }), text ? 1500 : 0)
      }
      terminate() {}
    }
    Object.assign(window, { OfflineAudioContext: FakeAudioContext, Worker: FakeWorker })
  })
}

test('Bewertung der Aussprache auch bei einzelnen Wörtern', async ({ page }) => {
  await fakeAssessment(page)
  const due = { version: 1, cards: { 'conoscersi.grazie': { level: 3, due: '2020-01-01' } }, lessons: { 'conoscersi/1': '2020-01-01' }, days: [] }
  await page.addInitScript((json) => localStorage.setItem('miolingo.progress', json), JSON.stringify(due))
  await page.goto('')
  await button(page, 'Üben').click()
  await expect(page.locator('h1')).toHaveText('Sag es auf Italienisch')
  await button(page, 'Aufnehmen').click()
  await button(page, 'Aufnahme beenden').click()
  await expect(page.locator('.prompt .unclear')).toHaveText('grazie')
  await expect(page.getByText('Das klang noch anders')).toBeVisible()
})

test('Bewertung der Aussprache mit Anzeige während der Wartezeit', async ({ page }) => {
  await fakeAssessment(page)
  await page.goto('')
  await button(page, 'Sitzung starten').click()
  while ((await page.locator('h1').textContent()) !== 'Hör zu und sprich nach') await solveStep(page)
  const [first] = tokens((await page.locator('.prompt .foreign').textContent())!)

  const top = async () => (await page.locator('.mic').boundingBox())!.y
  const before = await top()
  await button(page, 'Aufnehmen').click()
  await button(page, 'Aufnahme beenden').click()
  await expect(page.getByText('Ich höre mir deine Aufnahme an')).toBeVisible()
  await expect(page.getByText(`Achte noch auf: ${first}`)).toBeVisible()
  await expect(page.locator('.prompt .unclear')).toHaveCount(1)
  expect(await top()).toBe(before)

  await button(page, 'Aufnehmen').click()
  await expect(page.locator('.prompt .unclear')).toHaveCount(0)
})

test('das Modell für die Aussprache lädt erst auf Wunsch', async ({ page }) => {
  const requests: string[] = []
  page.on('request', (r) => requests.push(r.url()))
  await page.goto('#/einstellungen')
  await expect(page.getByRole('switch', { name: 'Aussprache bewerten' })).not.toBeChecked()
  expect(requests.filter((url) => /huggingface|ort-wasm/.test(url))).toEqual([])
})

test('Regel vor der Übung und Begründung danach', async ({ page }) => {
  await page.goto('#/einheit/famiglia')
  await page.getByRole('button', { name: /Lektion 5/ }).click()
  await button(page, 'Weiter').click()
  await solvePairs(page)
  await button(page, 'Gleich zur Regel').click()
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

const finishedUnit = (id: string) => ({
  ...stored,
  lessons: Object.fromEntries([1, 2, 3, 4, 5].map((n) => [`${id}/${n}`, '2020-01-01'])),
})
const seedWith = (page: Page, progress: unknown) =>
  page.addInitScript((json) => localStorage.setItem('miolingo.progress', json), JSON.stringify(progress))

test('Dialog mit falscher und richtigen Antworten', async ({ page }) => {
  await seedWith(page, finishedUnit('al-bar'))
  await page.goto('#/einheit/al-bar')
  await page.getByRole('button', { name: /^Dialog/ }).click()

  const choices = units.find((u) => u.id === 'al-bar')!.dialog.turns.flatMap((t) => ('options' in t ? [t.options] : []))
  await button(page, choices[0]![1]!).click()
  await expect(page.getByText('passt hier nicht')).toBeVisible()
  await expect(button(page, choices[0]![1]!)).toBeDisabled()
  for (const [right] of choices) {
    await button(page, right!).click()
    await button(page, 'Weiter').click()
  }
  if (await button(page, 'Weiter').count()) await button(page, 'Weiter').click()
  await expect(page.getByText('ein ganzes Gespräch')).toBeVisible()
  await button(page, 'Fertig').click()
  await expect(page.getByRole('button', { name: /Dialog geschafft/ })).toBeVisible()
})

test('Antworten lassen sich ändern, wenn sie erst bestätigt werden', async ({ page }) => {
  await seedWith(page, finishedUnit('al-bar'))
  await page.goto('#/einstellungen')
  await page.getByLabel('Antworten erst bestätigen').check()
  await page.reload()
  await expect(page.getByLabel('Antworten erst bestätigen')).toBeChecked()
  const { dialog, story } = units.find((u) => u.id === 'al-bar')!

  await page.goto('#/einheit/al-bar')
  await page.getByRole('button', { name: /^Dialog/ }).click()
  const [right, wrong] = dialog.turns.flatMap((t) => ('options' in t ? [t.options] : []))[0]!
  await expect(button(page, 'Prüfen')).toBeDisabled()
  await button(page, wrong!).click()
  await expect(page.getByText('passt hier nicht')).toHaveCount(0)
  await button(page, right!).click()
  await expect(button(page, wrong!)).toHaveAttribute('aria-pressed', 'false')
  await button(page, 'Prüfen').dblclick()
  await expect(page.getByText('Sprich deine Antwort jetzt laut nach.')).toBeVisible()
  await button(page, 'Beenden').click()

  await page.getByRole('button', { name: /Hörgeschichte/ }).click()
  await button(page, 'Text zeigen').click()
  await button(page, 'Zu den Fragen').click()
  const { q, options } = story.questions[0]!
  await button(page, options[1]!).click()
  await button(page, options[0]!).click()
  await expect(page.getByText('Richtig verstanden.')).toHaveCount(0)

  // Ein Doppeltipp auf „Prüfen“ überspringt die Rückmeldung nicht.
  await button(page, 'Prüfen').dblclick()
  await expect(page.getByText('Richtig verstanden.')).toBeVisible()
  await button(page, 'Weiter').click()
  await expect(page.getByRole('heading', { name: q })).toHaveCount(0)
})

test('Hörgeschichte mit Fragen', async ({ page }) => {
  await seedWith(page, finishedUnit('al-bar'))
  await page.goto('#/einheit/al-bar')
  await page.getByRole('button', { name: /Hörgeschichte/ }).click()
  await expect(button(page, 'Zu den Fragen')).toBeDisabled()
  await button(page, 'Text zeigen').click()
  await button(page, 'Zu den Fragen').click()
  for (const { options } of units.find((u) => u.id === 'al-bar')!.story.questions) {
    await button(page, options[0]!).click()
    await expect(page.getByText('Richtig verstanden')).toBeVisible()
    await button(page, 'Weiter').click()
  }
  await button(page, 'Wort für Wort').click()
  await expect(page.locator('.word-by-word').first()).toBeVisible()
  await button(page, 'Ganze Sätze').click()
  await button(page, 'Fertig').click()
  await expect(page.getByText('eine ganze Geschichte')).toBeVisible()
  await expect(page.getByText('Eine neue Fliese')).toBeVisible()
  await expect(page.locator('.lifting')).toHaveCSS('opacity', '0')
})

/** Jede Aufnahme endet fast sofort. Die kurze Pause lässt wie beim echten Laden erst „emptied“ durch. */
const fastAudio = (page: Page) =>
  page.addInitScript(() => {
    let ended = false
    Object.defineProperties(HTMLMediaElement.prototype, {
      ended: { get: () => ended },
      paused: { get: () => ended },
      play: {
        value: async function (this: HTMLMediaElement) {
          ended = false
          await new Promise((resolve) => setTimeout(resolve, 30))
          setTimeout(() => {
            ended = true
            this.dispatchEvent(new Event('ended'))
          }, 20)
        },
      },
    })
  })

test('Hörverstehen: zweimal hören, wiedergeben, nachlesen', async ({ page }) => {
  await fastAudio(page)
  await seedWith(page, finishedUnit('numeri'))
  await page.goto('#/einheit/numeri')
  await page.getByRole('button', { name: /Hörverstehen/ }).click()
  const { setting, lines, gist, details, points } = units.find((u) => u.id === 'numeri')!.listening
  const answer = async (option: string) => {
    await button(page, option).click()
    await expect(page.getByText('Richtig verstanden')).toBeVisible()
    await button(page, 'Weiter').click()
  }

  await expect(page.getByText(setting)).toBeVisible()
  await expect(button(page, 'Zur Frage')).toBeDisabled()
  await expect(page.getByText(lines[0]!.text)).toHaveCount(0)
  expect((await page.getByLabel('Fortschritt beim Hören').boundingBox())!.height).toBeLessThan(20)
  await button(page, 'Anhören').click()
  await button(page, 'Zur Frage').click()
  await answer(gist.options[0]!)

  await expect(page.getByText(details[0]!.q)).toBeVisible()
  await expect(button(page, 'Zu den Fragen')).toBeDisabled()
  await button(page, 'Anhören').click()
  await button(page, 'Zu den Fragen').click()
  for (const { options } of details) await answer(options[0]!)

  await button(page, 'Kernpunkte zeigen').click()
  await page.getByLabel(points[0]!).check()
  await button(page, 'Text zeigen').click()
  await expect(page.getByText(lines[0]!.de)).toBeVisible()
  await button(page, 'Fertig').click()
  await expect(page.getByText('wie im Alltag gehört')).toBeVisible()
  await button(page, 'Fertig').click()
  await expect(page.getByRole('button', { name: /Hörverstehen geschafft/ })).toBeVisible()
})

test('Hörverstehen ab Stufe 3 wird auf Italienisch wiedergegeben', async ({ page }) => {
  await page.route('**/audio/**', (route) => route.abort())
  await seedWith(page, finishedUnit('weekend'))
  await page.goto('#/einheit/weekend')
  await page.getByRole('button', { name: /Hörverstehen/ }).click()
  const { gist, details } = units.find((u) => u.id === 'weekend')!.listening
  const answer = async (option: string) => {
    await button(page, option).click()
    await button(page, 'Weiter').click()
  }

  await button(page, 'Anhören').click()
  await button(page, 'Zur Frage').click()
  await answer(gist.options[0]!)
  await button(page, 'Anhören').click()
  await button(page, 'Zu den Fragen').click()
  for (const { options } of details) await answer(options[0]!)
  await expect(page.getByText('Erzähl es laut auf Italienisch.')).toBeVisible()
})

test('Hörverstehen geht ohne Ton trotzdem weiter', async ({ page }) => {
  await page.route('**/audio/**', (route) => route.abort())
  await seedWith(page, finishedUnit('numeri'))
  await page.goto('#/einheit/numeri')
  await page.getByRole('button', { name: /Hörverstehen/ }).click()
  await button(page, 'Anhören').click()
  await button(page, 'Zur Frage').click()
  await expect(page.getByRole('heading', { name: 'Was heißt das für dich?' })).toBeVisible()
})

test('Einheit nach bestandenem Test überspringen', async ({ page }) => {
  await page.goto('#/einheit/famiglia')
  await button(page, 'Kann ich schon').click()
  while (await solveStep(page));
  await expect(page.getByText('Du kannst „Familie“ überspringen')).toBeVisible()
  await button(page, 'Fertig').click()
  await expect(button(page, 'Kann ich schon')).toHaveCount(0)
})

test('nicht bestandener Test lässt den Lernstand unverändert', async ({ page }) => {
  await page.goto('#/einheit/famiglia')
  await button(page, 'Kann ich schon').click()
  await solvePairs(page)
  await solvePairs(page)
  while (await button(page, 'Prüfen').count()) {
    const pool = page.locator('.pool button:enabled')
    if (await pool.count()) await pool.first().click()
    else {
      const german = await page.locator('.prompt p').last().textContent()
      await button(page, sentences.find((s) => s.de === german)!.gap![1]!).click()
    }
    await button(page, 'Prüfen').click()
    await button(page, 'Weiter').click()
  }
  await expect(page.getByText('sitzt noch nicht ganz')).toBeVisible()
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('miolingo.progress')!).cards)).toEqual({})
})

test('freie Übersetzung lässt sich selbst als richtig werten', async ({ page }) => {
  await seedWith(page, { ...stored, cards: { 'al-bar.s01': { level: 4, due: '2020-01-01' } } })
  await page.goto('')
  await button(page, 'Üben').click()
  await expect(page.locator('h1')).toHaveText('Schreib es auf Italienisch')
  await page.getByLabel('Deine Antwort').fill('non lo so')
  await button(page, 'Prüfen').click()
  await button(page, 'Meine Antwort war auch richtig').click()
  await expect(page.getByText('1 von 1 Wörtern und Sätzen')).toBeVisible()
})

test('frei erzählen, sich anhören und das Beispiel vergleichen', async ({ page }) => {
  await fakeMicrophone(page)
  await seedWith(page, finishedUnit('weekend'))
  await page.goto('#/einheit/weekend')
  await page.getByRole('button', { name: /Erzähl selbst/ }).click()
  const { cues, lines } = units.find((u) => u.id === 'weekend')!.tell!

  await button(page, 'Satzanfänge zeigen').click()
  await expect(page.getByText(cues[0]!.text)).toBeVisible()
  await button(page, 'Aufnehmen').click()
  await expect(button(page, 'Beispiel anhören')).toBeDisabled()
  await button(page, 'Aufnahme beenden').click()
  await expect(button(page, 'Meine Aufnahme')).toBeVisible()
  await button(page, 'Beispiel anhören').click()
  await expect(page.getByText(lines[0]!.text)).toBeVisible()
  await button(page, 'Fertig').click()
  await expect(page.getByText('frei auf Italienisch erzählt')).toBeVisible()
  await button(page, 'Fertig').click()
  await expect(page.getByRole('button', { name: /Erzähl selbst geschafft/ })).toBeVisible()
})

test('frei erzählen geht auch ohne Mikrofon', async ({ page }) => {
  await page.addInitScript(() => Reflect.deleteProperty(window, 'MediaRecorder'))
  await seedWith(page, finishedUnit('weekend'))
  await page.goto('#/einheit/weekend')
  await page.getByRole('button', { name: /Erzähl selbst/ }).click()
  await expect(button(page, 'Aufnehmen')).toHaveCount(0)
  await button(page, 'Beispiel anhören').click()
  await button(page, 'Fertig').click()
  await expect(page.getByText('frei auf Italienisch erzählt')).toBeVisible()
})

test('Abbruch im Dialog behält die geschaffte Lektion', async ({ page }) => {
  await seedWith(page, { ...stored, cards: {}, lessons: { 'al-bar/1': '2020-01-01', 'al-bar/2': '2020-01-01', 'al-bar/3': '2020-01-01' } })
  await page.goto('')
  await button(page, 'Sitzung starten').click()
  const title = units.find((u) => u.id === 'al-bar')!.dialog.title
  while ((await page.locator('h1').textContent()) !== title) await solveStep(page)
  await button(page, 'Beenden').click()
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('miolingo.progress')!))
  expect(Object.keys(saved.lessons)).toContain('conoscersi/1')
  expect(saved.days).toHaveLength(2)
})

test('fehlender Ton wird in der Hörgeschichte gemeldet', async ({ page }) => {
  await page.route('**/*.mp3*', (route) => route.abort())
  await seedWith(page, finishedUnit('al-bar'))
  await page.goto('#/einheit/al-bar')
  await page.getByRole('button', { name: /Hörgeschichte/ }).click()
  await button(page, 'Geschichte anhören').click()
  await expect(page.getByRole('alert')).toBeVisible()
  await expect(button(page, 'Zu den Fragen')).toBeDisabled()
})

test('Lektionen und alle Übungen legen das Bild einer Einheit', async ({ page }) => {
  const picture = page.locator('.picture').first()
  const done = finishedUnit('al-bar')
  await seedWith(page, done)
  await page.goto('#/einheit/al-bar')
  await expect(picture).toHaveAccessibleName('Bild mit 19 von 24 Fliesen')
  await expect(picture.locator('.cover')).toHaveCount(5)
  const lessons = { ...done.lessons, 'al-bar/dialog': '2020-01-01', 'al-bar/story': '2020-01-01', 'al-bar/listening': '2020-01-01', 'al-bar/reading': '2020-01-01' }
  await seedWith(page, { ...done, lessons })
  await page.reload()
  await expect(picture).toHaveAccessibleName('Bild mit 23 von 24 Fliesen')
  await expect(page.getByText(/Alfonso Bialetti/)).toHaveCount(0)
  await seedWith(page, { ...done, lessons: { ...lessons, 'al-bar/roleplay': '2020-01-01' } })
  await page.reload()
  await expect(picture).toHaveAccessibleName('Kaffee aus der Moka')
  await expect(page.getByText('Il caffè', { exact: true })).toBeVisible()
  await expect(page.getByText(/Alfonso Bialetti/)).toBeVisible()
})

test('Paare-Sprint mit Nachschub, Abzug, Ende und Rekord', async ({ page }) => {
  await page.clock.install({ time: new Date('2026-01-15T10:00:00') })
  await seed(page)
  await page.addInitScript((p) => localStorage.getItem('sprint') || (localStorage.setItem('miolingo.progress', p), localStorage.setItem('sprint', '1')), JSON.stringify(finishedUnit('al-bar')))
  await page.goto('')
  await button(page, 'Los geht’s').click()

  const italian = page.locator('.column[lang=it] button:enabled')
  const german = page.locator('.column[lang=de] button:enabled')
  const partner = async (it: string) => {
    const shown = await german.allTextContents()
    return words.find((w) => w.text === it && shown.includes(w.de))!.de
  }
  for (let i = 1; i <= 4; i++) {
    const it = (await italian.first().textContent())!
    const de = await partner(it)
    await button(page, it).click()
    await button(page, de).click()
    await expect(page.locator('.tally')).toHaveText(`${i} Paare`.replace('1 Paare', '1 Paar'))
    await page.clock.runFor(400)
  }
  await expect(italian).toHaveCount(5)

  const wrong = (await italian.first().textContent())!
  const right = await partner(wrong)
  await button(page, wrong).click()
  await german.filter({ hasNotText: right }).first().click()
  await expect(page.getByText('2 Sekunden Abzug')).toBeVisible()

  await page.clock.runFor(95_000)
  await expect(page.getByRole('heading', { name: 'Nuovo record!' })).toBeVisible()
  await expect(page.locator('.score')).toHaveText('4')
  await expect(page.getByText('Noch 26 Paare bis Bronze.')).toBeVisible()
  await expect(page.getByRole('button', { name: wrong })).toBeVisible()
  await button(page, 'Fertig').click()
  await expect(page.getByText('Rekord 4')).toBeVisible()
  await page.reload()
  await expect(page.getByText('Rekord 4')).toBeVisible()
})

test('Paare-Sprint erreicht eine Stufe', async ({ page }) => {
  await page.clock.install({ time: new Date('2026-01-15T10:00:00') })
  await seedWith(page, { ...finishedUnit('al-bar'), sprintBest: 57 })
  await page.goto('')
  await expect(page.locator('.rank')).toHaveText('SilberNoch 13 Paare bis Gold.')
  await button(page, 'Los geht’s').click()

  const status = page.getByRole('status')
  for (let i = 1; i <= 30; i++) {
    await expect(status).toBeEmpty()
    const it = (await page.locator('.column[lang=it] button:enabled').first().textContent())!
    const shown = await page.locator('.column[lang=de] button:enabled').allTextContents()
    await button(page, it).click()
    await button(page, words.find((w) => w.text === it && shown.includes(w.de))!.de).click()
    await expect(page.locator('.tally span')).toHaveText(`${i}`)
    await page.clock.runFor(400)
  }
  await expect(status).toHaveText('Bronze erreicht!')

  await page.clock.runFor(95_000)
  await expect(page.getByText('Bronze. Noch 20 Paare bis Silber.')).toBeVisible()
  await button(page, 'Fertig').click()
  await expect(page.locator('.rank')).toHaveText('SilberNoch 13 Paare bis Gold.')
})

test('Mikrofon bleibt auf Wunsch bis zum Ende der Sitzung an', async ({ page }) => {
  await fakeMicrophone(page)
  await page.goto('#/einstellungen')
  await page.getByLabel('Mikrofon während der Sitzung anlassen').check()
  await page.goto('#/')
  await button(page, 'Sitzung starten').click()
  while ((await page.locator('h1').textContent()) !== 'Hör zu und sprich nach') await solveStep(page)

  for (let i = 0; i < 2; i++) {
    await button(page, 'Aufnehmen').click()
    await button(page, 'Aufnahme beenden').click()
    await expect(button(page, 'Vergleichen')).toBeVisible()
  }
  await expect(page.locator('html')).toHaveAttribute('data-asked', '1')
  await expect(page.locator('html')).toHaveAttribute('data-mic', 'an')
  await button(page, 'Beenden').click()
  await expect(page.locator('html')).toHaveAttribute('data-mic', 'aus')
})

test('sichere Wörter selbst schreiben, mit Artikel', async ({ page }) => {
  await seedWith(page, { ...stored, cards: { 'al-bar.il-conto': { level: 4, due: '2020-01-01' } } })
  await page.goto('')
  await button(page, 'Üben').click()
  await expect(page.getByRole('heading', { name: 'Schreib es auf Italienisch' })).toBeVisible()
  await expect(page.getByPlaceholder('Mit Artikel')).toBeVisible()
  await page.getByLabel('Deine Antwort').fill('conto')
  await button(page, 'Prüfen').click()
  await expect(page.getByRole('heading', { name: 'Noch nicht ganz' })).toBeVisible()
})

test('Rollenspiel nach dem Dialog', async ({ page }) => {
  await fakeMicrophone(page)
  const done = finishedUnit('al-bar')
  await seedWith(page, { ...done, lessons: { ...done.lessons, 'al-bar/dialog': '2020-01-01' } })
  await page.goto('#/einheit/al-bar')
  await page.getByRole('button', { name: /Rollenspiel/ }).click()

  const mine = units.find((u) => u.id === 'al-bar')!.dialog.turns.flatMap((t) => ('options' in t ? [t] : []))
  for (const [i, { de, options }] of mine.entries()) {
    const turn = page.getByRole('region', { name: 'Du bist dran' })
    await expect(turn.getByText(de)).toBeVisible()
    await expect(turn.getByText(options[0]!)).toHaveCount(0)
    if (i === 0) {
      await button(page, 'Aufnehmen').click()
      await button(page, 'Aufnahme beenden').click()
    } else await button(page, 'Lösung zeigen').click()
    await expect(turn.getByText(options[0]!)).toBeVisible()
    await expect(button(page, 'Weiter')).toBeInViewport()
    await button(page, 'Weiter').click()
  }
  await button(page, 'Fertig').click()
  await expect(page.getByText('deine Rolle im Gespräch')).toBeVisible()
})

test('Hörmodus spielt Bekanntes nacheinander', async ({ page }) => {
  // Der Ton endet erst, wenn der Test es sagt.
  await page.addInitScript(() => {
    HTMLMediaElement.prototype.play = async function () {
      Object.assign(window, { endAudio: () => this.dispatchEvent(new Event('ended')) })
    }
  })
  await seedWith(page, { ...stored, lessons: { 'al-bar/dialog': '2020-01-01', 'al-bar/story': '2020-01-01' } })
  await page.goto('')
  await page.getByRole('link', { name: 'Zuhören' }).click()
  const { dialog, story } = units.find((u) => u.id === 'al-bar')!
  const title = page.locator('.listening-bar .strong')
  await expect(title).toHaveText('2 Stücke')
  await button(page, 'Abspielen').click()
  await expect(title).toHaveText(dialog.title)
  const lockScreen = () => page.evaluate(() => [navigator.mediaSession.metadata?.title, navigator.mediaSession.metadata?.artwork[0]?.src.slice(0, 14)])
  expect(await lockScreen()).toEqual([dialog.title, 'data:image/png'])
  await button(page, 'Text mitlesen').click()
  const current = page.locator('.story .current').first()
  await expect(current).toContainText(dialog.turns[0]!.de)
  await button(page, 'Wort für Wort').click()
  await expect(current).not.toContainText(dialog.turns[0]!.de)
  await expect(current.locator('.word-by-word > span').first()).toHaveText('Buongiorno!Guten Tag!')
  await button(page, 'Ganze Sätze').click()

  // Bis das Stück geladen ist, zählt ein Ende nicht.
  await expect(async () => {
    await page.evaluate(() => (window as unknown as { endAudio: () => void }).endAudio())
    await expect(title).toHaveText(story.title, { timeout: 200 })
  }).toPass()
  expect(await lockScreen()).toEqual([story.title, 'data:image/png'])
  await expect(button(page, 'Weiter')).toBeDisabled()
  await button(page, 'Zurück').click()
  await expect(title).toHaveText(dialog.title)
})

test('Rätselfrage führt zur Regel', async ({ page }) => {
  await page.goto('#/einheit/al-bar')
  await page.getByRole('button', { name: /Lektion 1/ }).click()
  const { discover, rule } = units.find((u) => u.id === 'al-bar')!.lessons[0]!
  while ((await page.locator('h1').textContent()) !== discover!.q) await solveStep(page)
  await button(page, discover!.options[1]!).click()
  await expect(page.getByText('Nicht ganz')).toBeVisible()
  await button(page, 'Zur Regel').click()
  await expect(page.getByRole('heading', { name: rule.title })).toBeVisible()
})

test('Lesetext führt Wörter ein und fragt nach dem Inhalt', async ({ page }) => {
  await seedWith(page, finishedUnit('al-bar'))
  await page.goto('#/einheit/al-bar')
  await page.getByRole('button', { name: /Lesetext/ }).click()
  for (let i = 0; i < 2; i++) {
    await button(page, 'Weiter').click()
    await solvePairs(page)
  }
  const { lines, questions } = units.find((u) => u.id === 'al-bar')!.reading
  await expect(page.getByText(lines[0]!.text)).toBeVisible()
  await expect(page.getByText(lines[0]!.de)).toHaveCount(0)
  await button(page, 'Wort für Wort').click()
  await expect(page.locator('.word-by-word')).toHaveCount(lines.length)
  await button(page, 'Zu den Fragen').click()
  for (const { options } of questions) {
    await button(page, options[0]!).click()
    await button(page, 'Weiter').click()
  }
  await expect(page.getByText(lines[0]!.de)).toBeVisible()
  await button(page, 'Fertig').click()
  await expect(page.getByText('zehn neue Wörter')).toBeVisible()
  await expect(page.getByText('Eine neue Fliese')).toBeVisible()
  const { cards } = await page.evaluate(() => JSON.parse(localStorage.getItem('miolingo.progress')!))
  expect(Object.keys(cards)).toContain('al-bar.la-tazza')
})

/** Merkt sich am Dokument, welcher Clip zuletzt lief. */
const trackAudio = (page: Page) =>
  page.addInitScript(() => {
    CacheStorage.prototype.open = () => Promise.reject(new Error('aus'))
    const blobs = new Map<Blob, string>()
    const urls = new Map<string, string>()
    const { fetch } = window
    window.fetch = async (...args) => {
      const response = await fetch(...args)
      const id = /audio\/(.+)\.mp3/.exec(String(args[0]))?.[1]
      const blob = response.blob.bind(response)
      if (id) response.blob = async () => blob().then((b) => (blobs.set(b, id), b))
      return response
    }
    const create = URL.createObjectURL.bind(URL)
    URL.createObjectURL = (object) => {
      const url = create(object)
      const id = object instanceof Blob && blobs.get(object)
      if (id) urls.set(url, id)
      return url
    }
    const { play } = HTMLMediaElement.prototype
    HTMLMediaElement.prototype.play = function () {
      document.documentElement.dataset.clip = urls.get(this.src) ?? ''
      return play.call(this)
    }
  })

const exam = (readContent('exams.yaml') as ExamSource[])[0]!
const firstStage = {
  ...stored,
  cards: {},
  lessons: Object.fromEntries(units.filter((u) => u.stage === 1).flatMap((u) => u.lessons.map((_, i) => [`${u.id}/${i + 1}`, '2020-01-01']))),
}

/** Löst den Stufentest. Ohne `byEar` bleiben die Diktate aus. */
async function solveExam(page: Page, byEar: boolean) {
  await button(page, 'Anhören').click()
  await button(page, 'Zu den Fragen').click()
  for (const { options } of exam.listening.questions) {
    await button(page, options[0]!).click()
    await button(page, 'Weiter').click()
  }
  const items = new Map(units.flatMap((u) => u.lessons.flatMap((l) => l.sentences).map((s) => [`${u.id}.${s.id}`, s])))
  for (let i = 0; i < 4; i++) {
    await expect(page.locator('h1')).toHaveText('Schreib, was du hörst')
    if (!byEar) {
      await button(page, 'Kann gerade nicht hören').click()
      continue
    }
    await button(page, 'Anhören').click()
    await expect(page.locator('html')).toHaveAttribute('data-clip', /\.s\d+/)
    await page.getByLabel('Deine Antwort').fill(items.get((await page.locator('html').getAttribute('data-clip'))!)!.text)
    await button(page, 'Prüfen').click()
    await button(page, 'Weiter').click()
  }
  for (let i = 0; i < 5; i++) await solveStep(page)
  const finishTask = async (points: string[]) => {
    await button(page, 'Vergleichen').click()
    for (const point of points) await page.getByLabel(point).check()
    await button(page, 'Weiter').click()
  }
  await expect(button(page, 'Vergleichen')).toBeDisabled()
  await page.getByLabel('Dein Text').fill('Ciao, sono Alex.')
  await finishTask(exam.writing.points)
  for (let i = 0; i < 4; i++) await solveStep(page)
  await finishTask(exam.speaking.points.slice(1))
}

test('Stufentest bestehen', async ({ page }) => {
  await fastAudio(page)
  await trackAudio(page)
  await seedWith(page, firstStage)
  await page.goto('')
  await button(page, 'Test starten').click()
  await solveExam(page, true)
  await expect(page.getByRole('heading', { name: 'Ben fatto!' })).toBeVisible()
  await expect(page.locator('.scores li')).toHaveText(['Hören8 von 8', 'Schreiben8 von 8', 'Sprechen6 von 7'])
  const { cards, exams } = await page.evaluate(() => JSON.parse(localStorage.getItem('miolingo.progress')!))
  expect(Object.keys(exams)).toEqual(['1'])
  expect(Object.keys(cards).filter((id) => id.startsWith('exam'))).toEqual([])
  expect(Object.keys(cards)).toHaveLength(13)
  await button(page, 'Fertig').click()
  await page.getByText('Stufe 1, Auffrischen').first().click()
  await expect(page.getByText('Bestanden', { exact: true })).toBeVisible()
})

test('Stufentest scheitert an einem einzelnen Bereich', async ({ page }) => {
  await fastAudio(page)
  await seedWith(page, firstStage)
  await page.goto('')
  await button(page, 'Test starten').click()
  await solveExam(page, false)
  await expect(page.getByRole('heading', { name: 'Quasi!' })).toBeVisible()
  await expect(page.locator('.scores li').first()).toHaveText('Hören4 von 8')
  await expect(page.getByText('im Hörmodus noch einmal')).toBeVisible()
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('miolingo.progress')!).exams)).toBeUndefined()
})

test('Figuren stellen sich vor und bewegen beim Sprechen den Mund', async ({ page }) => {
  // Der Ton läuft, bis der Test ihn beendet.
  await page.addInitScript(() => {
    HTMLMediaElement.prototype.play = async function () {
      Object.assign(window, { endAudio: () => this.dispatchEvent(new Event('ended')) })
    }
  })
  await seedWith(page, finishedUnit('famiglia'))
  await page.goto('')
  await page.getByRole('button', { name: /anhören$/ }).click()
  await expect(page.locator('.hero')).toContainText(/Ciao, sono (Marco|Giulia|Sofia|Leo)!/)
  await expect(page.locator('.face .talking')).toBeVisible()
  await page.evaluate(() => (window as unknown as { endAudio: () => void }).endAudio())
  await expect(page.locator('.face .talking')).toHaveCount(0)

  await page.goto('#/einheit/famiglia')
  await page.getByRole('button', { name: /^Dialog/ }).click()
  await expect(page.locator('.said .giulia.talking')).toHaveCount(1)
  await expect(page.locator('.mine .figure')).toHaveCount(0)
})

for (const width of [320, 375, 393]) {
  test(`Startseite bleibt bei ${width} Punkten Breite im Rahmen`, async ({ page }) => {
    await page.setViewportSize({ width, height: 700 })
    await page.clock.setFixedTime(new Date('2026-12-27T09:00:00'))
    await page.goto('./')
    const right = async (target: Locator) => (await target.boundingBox())!.x + (await target.boundingBox())!.width
    expect(await right(button(page, 'Sitzung starten'))).toBeLessThanOrEqual(width - 16)
    expect(await right(page.locator('.face'))).toBeLessThanOrEqual(width - 16)
    expect(await page.locator('h1').evaluate((h) => h.scrollWidth <= h.clientWidth && h.clientHeight < 60)).toBe(true)
  })
}

test('Fehler melden öffnet das Formular mit der eigenen Version', async ({ page }) => {
  for (const address of ['./', '#/einstellungen']) {
    await page.goto(address)
    const link = page.getByRole('link', { name: 'Fehler melden' })
    const url = new URL((await link.getAttribute('href'))!)
    const version = url.searchParams.get('version')!
    expect(version).toMatch(/^MioLingo \d{4}\.\d\d\.\d\d-[0-9a-f]{7}$/)
    await expect(page.getByText(version)).toBeVisible()

    const form = parse(readFileSync(`.github/ISSUE_TEMPLATE/${url.searchParams.get('template')}`, 'utf8')) as { body: { id?: string }[] }
    expect(form.body.map((field) => field.id)).toContain('version')
  }
})

test.describe('iPad', () => {
  const box = async (locator: Locator) => (await locator.boundingBox())!

  test('im Querformat stehen Aufgabe und Antwort nebeneinander', async ({ page }) => {
    await page.setViewportSize({ width: 1180, height: 760 })
    await seed(page)
    for (const hash of ['', '#/einheit/conoscersi', '#/einstellungen', '#/hoeren']) {
      await page.goto(hash)
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(1180)
    }

    await page.goto('#/einheit/conoscersi')
    const picture = await box(page.locator('.picture'))
    expect((await box(page.getByRole('heading', { name: 'Lektionen' }))).x).toBeGreaterThan(picture.x + picture.width)

    await page.goto('')
    await button(page, 'Üben').click()
    const prompt = await box(page.locator('.prompt'))
    const check = await box(button(page, 'Prüfen'))
    expect(check.x).toBeGreaterThanOrEqual(prompt.x + prompt.width)
    while (await solveStep(page));
    await expect(button(page, 'Fertig')).toBeInViewport()
  })

  test('im Hochformat bleibt eine breitere Spalte', async ({ page }) => {
    await page.setViewportSize({ width: 820, height: 1100 })
    await page.goto('#/einheit/conoscersi')
    const picture = await box(page.locator('.picture'))
    expect(picture.width).toBeGreaterThan(600)
    expect((await box(page.getByRole('heading', { name: 'Lektionen' }))).y).toBeGreaterThan(picture.y + picture.height)
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(820)
  })
})

test('Einstufung ohne Vorkenntnisse beginnt vorn', async ({ page }) => {
  await page.goto('')
  await button(page, 'Ja, einstufen').click()
  const suggestion = page.getByRole('heading', { name: 'Dein Einstieg' })
  let tasks = 0
  while (!(await suggestion.count())) {
    await button(page, 'Weiß ich nicht').click()
    tasks++
  }
  expect(tasks).toBeLessThanOrEqual(10)
  await expect(page.getByText(`Einheit 1, ${units[0]!.title}`)).toBeVisible()
  await expect(button(page, 'Eine früher')).toBeDisabled()
  await button(page, 'Hier anfangen').click()
  await expect(page.getByText(`${units[0]!.title}, Lektion 1`)).toBeVisible()
})

test('Einstufung aus den Einstellungen überspringt Einheiten', async ({ page }) => {
  await seed(page)
  await page.goto('#/einstellungen')
  await button(page, 'Einstufen').click()

  // Beim ersten Hörsatz auf Text wechseln, danach kommt keiner mehr.
  const suggestion = page.getByRole('heading', { name: 'Dein Einstieg' })
  const heading = page.locator('.step h1')
  let heard = 0
  while (!(await suggestion.count())) {
    if ((await heading.textContent()) === 'Was hörst du?') {
      heard++
      await button(page, 'Kann gerade nicht hören').click()
      await expect(heading).toHaveText('Übersetze den Satz')
    }
    if ((await heading.textContent()) === 'Was fehlt?') await answerGap(page, 'Weiter')
    else await answerTiles(page, 'Weiter')
    await expect(page.locator('.feedback')).toHaveCount(0)
  }
  expect(heard).toBe(1)
  const travel = units.filter((u) => !u.schoolOnly)
  await expect(page.getByText(`Einheit ${travel.length}, ${travel.at(-1)!.title}`)).toBeVisible()

  await button(page, 'Eine früher').click()
  const entry = travel.at(-2)!
  await expect(page.getByText(`Einheit ${travel.length - 1}, ${entry.title}`)).toBeVisible()
  await button(page, 'Hier anfangen').click()
  await expect(page.getByText(`${entry.title}, Lektion 1`)).toBeVisible()

  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('miolingo.progress')!))
  expect(saved.lessons['conoscersi/1']).toBe('2020-01-01')
  expect(saved.cards['conoscersi.ciao']).toEqual(stored.cards['conoscersi.ciao'])
  expect(saved.days).toEqual(stored.days)
  await page.goto('#/einstellungen')
  await expect(button(page, 'Einstufen')).toBeVisible()
})
