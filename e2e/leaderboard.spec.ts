import { expect, type Page } from '@playwright/test'
import { readFileSync } from 'node:fs'
import { button } from './solve'
import { test } from './test'

const SERVICE = 'http://localhost:8787'

// Aufrufe einer Seite, die ein Service Worker steuert, gehen an `page.route` vorbei.
test.use({ serviceWorkers: 'block' })

const lessons = Object.fromEntries([1, 2, 3, 4, 5].map((n) => [`al-bar/${n}`, '2020-01-01']))
const progress = JSON.stringify({ version: 1, cards: {}, lessons, days: [] })

test.beforeEach(({ page }) => page.addInitScript((json) => localStorage.setItem('miolingo.progress', json), progress))

type Call = { action: string; body: Record<string, unknown> }

/** Antwortet wie der Dienst, solange `online` gilt. */
async function fakeService(page: Page) {
  const service = { online: true, calls: [] as Call[] }
  await page.route(`${SERVICE}/*`, async (route) => {
    if (!service.online) return route.abort()
    const action = new URL(route.request().url()).pathname.slice(1)
    service.calls.push({ action, body: route.request().postDataJSON() })
    const headers = { 'Access-Control-Allow-Origin': '*' }
    if (action === 'auskunft') return route.fulfill({ headers, json: [{ name: 'Anna', pairs: 1 }] })
    if (action === 'woche') {
      const own = service.calls.filter((c) => c.action === 'woche-melden').map(({ body }) => ({ name: body.name, days: body.days, words: body.words, streak: body.streak, own: true }))
      return route.fulfill({ headers, json: [{ name: 'Ben', days: 0b1011, words: 30, streak: 64, own: false }, ...own.slice(-1)] })
    }
    if (action !== 'liste') return route.fulfill({ status: 204, headers })
    const own = service.calls.filter((c) => c.action === 'melden').map(({ body }) => ({ name: body.name, language: body.language, level: body.level, pairs: body.pairs, own: true }))
    return route.fulfill({ headers, json: [{ name: 'Ben', language: 'en', level: 1, pairs: 40, own: false }, { name: 'Cleo', language: 'it', level: 3, pairs: 20, own: false }, ...own.slice(-1)] })
  })
  return service
}

async function joinGroup(page: Page, code: string) {
  await page.goto('#/rangliste')
  await page.getByLabel('Spitzname').fill('Anna')
  await page.getByLabel('Code der Gruppe').fill(code)
  await button(page, code ? 'Gruppe beitreten' : 'Gruppe gründen').click()
}

/** Spielt eine Runde mit einem gefundenen Paar. */
async function playRound(page: Page) {
  await page.goto('#/')
  await button(page, 'Los geht’s').click()
  const italian = page.locator('.column[lang=it] button')
  const german = page.locator('.column[lang=de] button')
  await italian.first().click()
  for (let i = 0; i < 5 && (await page.locator('.tally').textContent()) === '0 Paare'; i++) {
    if ((await italian.first().getAttribute('aria-pressed')) !== 'true') await italian.first().click()
    await german.nth(i).click()
  }
  await expect(page.locator('.tally')).toHaveText('1 Paar')
  await page.clock.runFor(95_000)
}

test('Gruppe beitreten, Ergebnis melden, verlassen', async ({ page }) => {
  await page.clock.install({ time: new Date('2026-01-15T10:00:00') })
  const service = await fakeService(page)
  await joinGroup(page, 'falsch')
  await expect(page.getByText('Der Code stimmt nicht.')).toBeVisible()
  expect(service.calls).toEqual([])
  await page.getByLabel('Code der Gruppe').fill('abcd-efgh')
  await button(page, 'Gruppe beitreten').click()
  await expect(page.getByText('ABCD-EFGH')).toBeVisible()
  await button(page, 'Paare-Sprint').click()
  await expect(page.locator('.ranking').first()).toHaveText('1.Ben 🇬🇧40')

  await playRound(page)
  await expect(page.locator('.ranking').first().locator('li')).toHaveText(['1.Ben 🇬🇧40', '2.Anna (du) 🇮🇹1'])
  expect(service.calls.find((c) => c.action === 'melden')!.body).toMatchObject({ name: 'Anna', group: 'ABCDEFGH', language: 'it', week: '2026-01-12', level: 1, pairs: 1 })
  await button(page, 'Fertig').click()

  await page.getByRole('link', { name: 'Rangliste' }).click()
  service.online = false
  await button(page, 'Verlassen und meine Einträge löschen').click()
  await expect(page.getByText('ließen sich nicht löschen')).toBeVisible()
  service.online = true
  await button(page, 'Verlassen und meine Einträge löschen').click()
  await expect(button(page, 'Gruppe gründen')).toBeVisible()
  expect(service.calls.at(-1)!.action).toBe('loeschen')
  expect(await page.evaluate(() => localStorage.getItem('lingo.rangliste'))).toBeNull()
})

/** Lernstand mit einem Lerntag und einem Wort, das an diesem Tag sicher wurde. */
const learned = (id: string) => JSON.stringify({ version: 1, cards: { [id]: { level: 4, due: '2026-01-28' } }, lessons, days: ['2026-01-13', '2026-01-14'] })

test('Lerntage und Wörter aus allen Sprachen teilen und wieder abschalten', async ({ page }) => {
  await page.clock.install({ time: new Date('2026-01-15T10:00:00') })
  await page.addInitScript(([it, en]) => {
    localStorage.setItem('miolingo.progress', it!)
    localStorage.setItem('mylingo.progress', en!)
  }, [learned('al-bar.conto'), learned('hello.tea')])
  const service = await fakeService(page)
  await joinGroup(page, 'ABCD-EFGH')

  await expect(page.locator('.ranking .own')).toContainText('Anna (du)')
  await expect(page.locator('.ranking .own .value')).toHaveText('2')
  await expect(page.getByRole('img', { name: '64 Tage in Folge, Majolika' })).toBeVisible()
  await expect(page.getByText('32 von 50 Wörtern')).toBeVisible()
  const reports = () => service.calls.filter((c) => c.action === 'woche-melden')
  expect(reports().map((c) => c.body)).toMatchObject([{ name: 'Anna', week: '2026-01-12', days: 0b110, words: 2, streak: 2 }])

  await page.getByRole('switch').click()
  await expect(page.getByRole('switch')).not.toBeChecked()
  expect(service.calls.some((c) => c.action === 'woche-loeschen')).toBe(true)
  await page.reload()
  await expect(page.locator('.ranking').first()).toBeVisible()
  expect(reports()).toHaveLength(1)
})

test('Wer schon in einer Gruppe war, teilt erst nach Zustimmung', async ({ page }) => {
  await page.clock.install({ time: new Date('2026-01-15T10:00:00') })
  await page.addInitScript((json) => {
    localStorage.setItem('miolingo.progress', json)
    localStorage.setItem('lingo.rangliste', JSON.stringify({ device: '11111111-1111-4111-8111-111111111111', name: 'Anna', group: 'ABCDEFGH' }))
  }, learned('al-bar.conto'))
  const service = await fakeService(page)
  await page.goto('#/rangliste')
  await expect(page.getByText('erst, wenn du unten')).toBeVisible()
  await expect(page.locator('.ranking').first()).toBeVisible()
  expect(service.calls.filter((c) => c.action === 'woche-melden')).toEqual([])
  await page.getByRole('switch').click()
  await expect(page.locator('.ranking .own')).toBeVisible()
})

test('Eigene Daten sichern und Spitznamen ändern', async ({ page }) => {
  const service = await fakeService(page)
  await page.addInitScript(() => Object.assign(navigator, { canShare: () => false }))
  await joinGroup(page, 'ABCD-EFGH')
  const download = page.waitForEvent('download')
  await button(page, 'Meine Daten sichern').click()
  const file = await (await download).path()
  expect(JSON.parse(readFileSync(file, 'utf8'))).toEqual({ name: 'Anna', group: 'ABCDEFGH', entries: [{ name: 'Anna', pairs: 1 }] })

  const field = page.getByLabel('Spitzname', { exact: true })
  await button(page, 'Spitznamen ändern').click()
  await expect(field).toBeFocused()
  await expect(button(page, 'Spitznamen ändern')).toHaveCount(0)
  await field.fill('Falsch')
  await button(page, 'Abbrechen').click()
  await expect(page.locator('.nickname')).toHaveText('Spitzname: Anna')

  await button(page, 'Spitznamen ändern').click()
  await field.fill('Änni')
  await button(page, 'Spitznamen übernehmen').click()
  await expect(page.getByText('Dein Spitzname ist geändert.')).toBeVisible()
  expect(service.calls.filter((c) => c.action === 'umbenennen').map((c) => c.body.name)).toEqual(['Änni'])
  await page.reload()
  await expect(page.locator('.nickname')).toHaveText('Spitzname: Änni')
})

test('Ohne Verbindung wartet das Ergebnis', async ({ page }) => {
  await page.clock.install({ time: new Date('2026-01-15T10:00:00') })
  const service = await fakeService(page)
  await joinGroup(page, '')
  await expect(page.getByText(/^Code: [A-Z2-9]{4}-[A-Z2-9]{4}$/)).toBeVisible()

  service.online = false
  await playRound(page)
  await expect(page.getByText('gerade nicht erreichbar')).toBeVisible()
  expect(service.calls.filter((c) => c.action === 'melden')).toEqual([])

  service.online = true
  await page.reload()
  await expect.poll(() => service.calls.filter((c) => c.action === 'melden').length).toBe(1)
  await expect.poll(() => page.evaluate(() => localStorage.getItem('lingo.rangliste.offen'))).toBe('[]')
})

test('Wer nicht mitmacht, schickt nichts an den Dienst', async ({ page }) => {
  await page.clock.install({ time: new Date('2026-01-15T10:00:00') })
  const service = await fakeService(page)
  await page.goto('')
  await playRound(page)
  await expect(page.locator('.score')).toHaveText('1')
  await button(page, 'Fertig').click()
  await page.getByRole('link', { name: 'Rangliste' }).click()
  await page.getByText('Datenschutz', { exact: true }).click()
  await expect(page.getByText('Verantwortlich ist')).toBeVisible()
  expect(service.calls).toEqual([])
})
