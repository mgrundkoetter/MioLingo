import { expect, test, type Page } from '@playwright/test'
import { button } from './solve'

const START = '/MioLingo/'

/** Das Laden einer Sprache dauert auf einem ausgelasteten Rechner länger als sonst. */
const LOADING = { timeout: 20_000 }

const languageSwitch = (page: Page, name: string) => page.getByRole('switch', { name })

const progress = (lesson: string) => JSON.stringify({ version: 1, cards: {}, lessons: { [lesson]: '2026-12-01' }, days: [] })

const pretendInstalled = (page: Page) =>
  page.addInitScript(() => {
    const original = window.matchMedia.bind(window)
    window.matchMedia = (query) => (query.includes('standalone') ? ({ ...original(query), matches: true } as MediaQueryList) : original(query))
  })

/** Sprachen auf dem Gerät, erkennbar an Service Worker und Dateien */
const onDevice = (page: Page) =>
  page.evaluate(async () => {
    const codeOf = (address: string) => /\/MioLingo\/(\w\w)\/$/.exec(address)?.[1] ?? []
    const workers = (await navigator.serviceWorker.getRegistrations()).flatMap((r) => codeOf(r.scope))
    const stores = (await caches.keys()).flatMap(codeOf)
    return { workers: workers.sort(), stores: stores.sort() }
  })

test('Die App beginnt leer und lädt nur die gewählten Sprachen', async ({ page }) => {
  await pretendInstalled(page)
  await page.goto(START)
  await expect(page.locator('h1')).toHaveText('Welche Sprachen möchtest du lernen?')
  await expect(button(page, 'Los geht’s')).toBeDisabled()
  expect(await onDevice(page)).toEqual({ workers: [], stores: [] })

  await page.getByRole('checkbox', { name: 'Englisch' }).check()
  await page.getByRole('checkbox', { name: 'Spanisch' }).check()
  await button(page, 'Los geht’s').click()
  await expect(page).toHaveTitle('MyLingo', LOADING)
  expect(await onDevice(page)).toEqual({ workers: ['en', 'es'], stores: ['en', 'es'] })
  expect(await page.evaluate(() => caches.has('milingo-audio'))).toBe(false)
})

test('Sprache wechseln, beim Start fortsetzen und entfernen', async ({ page }) => {
  await pretendInstalled(page)
  await page.goto(START)
  await page.getByRole('checkbox', { name: 'Englisch' }).check()
  await button(page, 'Los geht’s').click()
  await expect(page).toHaveTitle('MyLingo', LOADING)

  // Beim Start speichert die App ihren leeren Stand, erst danach bleibt dieser stehen.
  const saved = () => page.evaluate(() => localStorage.getItem('mylingo.progress'))
  await expect.poll(saved).not.toBeNull()
  await page.evaluate((json) => localStorage.setItem('mylingo.progress', json), progress('my-school/1'))

  await page.goto('/MioLingo/en/#/einstellungen')
  await languageSwitch(page, 'Französisch').click()
  await expect(page.getByText('Französisch ist geladen.')).toBeVisible(LOADING)
  await page.goto('/MioLingo/en/#/sprachen')
  await page.getByRole('link', { name: 'Französisch' }).click()
  await expect(page).toHaveTitle('MonLingo', LOADING)
  await page.goto(START)
  await expect(page).toHaveTitle('MonLingo', LOADING)

  await page.goto('/MioLingo/fr/#/einstellungen')
  await expect(languageSwitch(page, 'Französisch')).toBeDisabled()
  const english = languageSwitch(page, 'Englisch')
  await english.click()
  await expect(page.getByText('Englisch entfernen?')).toBeVisible()
  await button(page, 'Abbrechen').click()
  await expect(english).toBeChecked()
  await english.click()
  await button(page, 'Englisch entfernen').click()
  await expect(page.getByText('Englisch ist entfernt.')).toBeVisible()
  await expect(english).not.toBeChecked()
  expect(await onDevice(page)).toEqual({ workers: ['fr'], stores: ['fr'] })
  expect(await page.evaluate(() => caches.has('mylingo-audio'))).toBe(false)
  expect(await saved()).toBe(progress('my-school/1'))

  await english.click()
  await expect(page.getByText('Englisch ist geladen.')).toBeVisible(LOADING)
  await page.goto('/MioLingo/fr/#/sprachen')
  await page.getByRole('link', { name: 'Englisch' }).click()
  await expect(page).toHaveTitle('MyLingo', LOADING)
  await expect(page.getByText('Meine Schule, Lektion 2')).toBeVisible()
})

test('Ab der zweiten Sprache führt der Globus zum Wechsel', async ({ page }) => {
  const globe = page.getByRole('link', { name: 'Sprache wechseln' })
  await page.goto(START)
  await page.getByRole('checkbox', { name: 'Englisch' }).check()
  await button(page, 'Los geht’s').click()
  await expect(page).toHaveTitle('MyLingo', LOADING)
  await expect(page.getByRole('link', { name: 'Einstellungen' })).toBeVisible()
  await expect.poll(async () => (await onDevice(page)).workers).toEqual(['en'])
  await expect(globe).toHaveCount(0)

  await page.goto('/MioLingo/en/#/einstellungen')
  await languageSwitch(page, 'Französisch').click()
  await expect(page.getByText('Französisch ist geladen.')).toBeVisible(LOADING)
  await page.goto('/MioLingo/en/#/')
  await globe.click()
  await expect(page.locator('.flags a')).toHaveText([/Englisch/, /Französisch/])
  await expect(page.getByRole('switch')).toHaveCount(0)
  await page.getByRole('link', { name: 'Sprachen hinzufügen oder entfernen' }).click()
  await expect(languageSwitch(page, 'Spanisch')).toBeInViewport()

  await page.goto('/MioLingo/en/#/sprachen')
  await page.getByRole('link', { name: 'Französisch' }).click()
  await expect(page).toHaveTitle('MonLingo')
  await expect(globe).toBeVisible()
})

test('Schlägt das Laden fehl, bleibt die App bedienbar', async ({ page }) => {
  await page.addInitScript(() => {
    const { register } = ServiceWorkerContainer.prototype
    ServiceWorkerContainer.prototype.register = function (url, options) {
      return String(url).includes('/es/') ? Promise.reject(new TypeError('offline')) : register.call(this, url, options)
    }
  })
  await page.goto(START)
  await page.getByRole('checkbox', { name: 'Spanisch' }).check()
  await button(page, 'Los geht’s').click()
  await expect(page.getByText('Das Laden hat nicht geklappt.')).toBeVisible()
  await expect(button(page, 'Los geht’s')).toBeEnabled()

  await page.goto('/MioLingo/it/#/einstellungen')
  await languageSwitch(page, 'Spanisch').click()
  await expect(page.getByText('Spanisch ließ sich nicht laden.')).toBeVisible()
  await expect(languageSwitch(page, 'Spanisch')).not.toBeChecked()
})

/** So verhält sich WebKit, nachdem man eine Seite während der Einrichtung ihres Service Workers verlassen hat. */
const registerHangs = (page: Page, code: string) =>
  page.addInitScript((path) => {
    const { register } = ServiceWorkerContainer.prototype
    ServiceWorkerContainer.prototype.register = function (url, options) {
      return String(url).includes(path) ? new Promise(() => {}) : register.call(this, url, options)
    }
  }, `/${code}/`)

test('Eine geladene Sprache öffnet auch, wenn der Browser nicht antwortet', async ({ page }) => {
  await page.goto(START)
  await page.getByRole('checkbox', { name: 'Englisch' }).check()
  await page.getByRole('checkbox', { name: 'Französisch' }).check()
  await button(page, 'Los geht’s').click()
  await expect(page).toHaveTitle('MyLingo', LOADING)

  await registerHangs(page, 'fr')
  await page.goto('/MioLingo/en/#/sprachen')
  await page.reload()
  await page.getByRole('link', { name: 'Französisch' }).click()
  await expect(page).toHaveTitle('MonLingo')
})

test('Antwortet der Browser beim Laden nicht, endet das Warten', async ({ page }) => {
  await page.clock.install()
  await registerHangs(page, 'es')
  await page.goto('/MioLingo/it/#/einstellungen')
  await languageSwitch(page, 'Spanisch').click()
  await expect(page.getByText('Spanisch wird geladen …')).toBeVisible()
  await page.clock.runFor(61_000)
  await expect(page.getByText('Spanisch ließ sich nicht laden.')).toBeVisible()
})

test('Wer schon Italienisch lernt, überspringt die Auswahl', async ({ page }) => {
  await page.addInitScript((json) => localStorage.setItem('miolingo.progress', json), progress('conoscersi/1'))
  await page.goto(`${START}#/einheit/al-bar`)
  await expect(page).toHaveURL(/\/MioLingo\/it\/#\/einheit\/al-bar$/)
  await page.goto('/MioLingo/it/')
  await expect(page.getByText('Kennenlernen, Lektion 2')).toBeVisible()
})

test('Eine einzeln installierte App führt zu Safari', async ({ page }) => {
  await pretendInstalled(page)
  await page.goto('/MioLingo/en/#/einstellungen')
  await expect(page.getByRole('link', { name: 'MioLingo in Safari öffnen' })).toHaveAttribute('href', `x-safari-http://localhost:4173${START}`)
})

test('Aus jeder Sprache wird dieselbe App installiert', async ({ page }) => {
  for (const code of ['it', 'en', 'fr', 'es']) {
    await page.goto(`${START}${code}/`)
    await expect(page.locator('link[rel="manifest"]')).toHaveAttribute('href', `${START}manifest.webmanifest`)
  }
  const manifest = await (await page.request.get(`${START}manifest.webmanifest`)).json()
  expect(manifest).toMatchObject({ name: 'MioLingo', start_url: START, scope: START })
})
