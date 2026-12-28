import { expect, test } from '@playwright/test'
import { button, solver } from './solve'

const ITALIAN = '/MioLingo/'

const PACKS = [
  { code: 'en', app: 'MyLingo', path: '/MioLingo/en/', storage: 'mylingo', greeting: /Good (morning|evening)!/, done: 'Well done!', word: 'classmate', first: 'my-school', second: 'Meine Schule, Lektion 2' },
  { code: 'fr', app: 'MonLingo', path: '/MioLingo/fr/', storage: 'monlingo', greeting: /(Bonjour|Bonsoir)\s!/, done: /Bien joué\s!/, word: 'au revoir', first: 'bonjour', second: 'Erste Begegnung, Lektion 2' },
  { code: 'es', app: 'MiLingo', path: '/MioLingo/es/', storage: 'milingo', greeting: /¡Buen[oa]s (días|tardes)!/, done: '¡Bien hecho!', word: 'buenos días', first: 'hola', second: 'Kennenlernen, Lektion 2' },
]

for (const { code, app, path, storage, greeting, done, word, first, second } of PACKS) {
  const { units, solveStep } = solver(code)

  test(`${app} ist eine eigene App mit eigenem Lernstand`, async ({ page }) => {
    await page.goto(path)
    await expect(page).toHaveTitle(app)
    await expect(page.locator('h1')).toHaveText(greeting)
    await page.getByRole('button', { name: 'Sitzung starten' }).click()
    await expect(page.getByText(word)).toBeVisible()
    const progress = { version: 1, cards: {}, lessons: { [`${first}/1`]: '2026-12-01' }, days: [] }
    await page.evaluate(([key, json]) => localStorage.setItem(key!, json!), [`${storage}.progress`, JSON.stringify(progress)])

    await page.goto(ITALIAN)
    await expect(page).toHaveTitle('MioLingo')
    expect(await page.evaluate(() => localStorage.getItem('miolingo.progress') ?? '')).not.toContain(first)
    await page.goto(`${ITALIAN}#/einstellungen`)
    await page.getByRole('link', { name: app }).click()
    await expect(page).toHaveTitle(app)
    await expect(page.getByText(second)).toBeVisible()
  })

  test(`Die italienische App lässt die Adresse von ${app} in Ruhe`, async ({ page }) => {
    await page.goto(ITALIAN)
    await page.evaluate(() => navigator.serviceWorker.ready.then(() => undefined))
    await page.reload()
    await expect.poll(() => page.evaluate(() => !!navigator.serviceWorker.controller)).toBe(true)
    await page.goto(path)
    await expect(page).toHaveTitle(app)
  })

  test(`${app} lehnt das Backup einer anderen Sprache ab`, async ({ page }) => {
    await page.goto(`${path}#/einstellungen`)
    const backup = JSON.stringify({ version: 1, cards: {}, lessons: { 'al-bar/1': '2026-12-01' }, days: [] })
    await page.locator('input[type=file]').setInputFiles({ name: 'b.json', mimeType: 'application/json', buffer: Buffer.from(backup) })
    await expect(page.getByText('gehört zu einer anderen Sprache')).toBeVisible()
  })

  for (const unit of units) {
    test(`${app}: Alle Lektionen von „${unit.title}“ lassen sich lösen`, async ({ page }) => {
      test.slow()
      const errors: string[] = []
      page.on('pageerror', (error) => errors.push(error.message))
      for (const number of unit.lessons.keys()) {
        await page.goto(`${path}#/einheit/${unit.id}`)
        await page.getByRole('button', { name: new RegExp(`Lektion ${number + 1}`) }).click()
        while (await solveStep(page));
        await expect(page.locator('h1')).toHaveText(done)
        await button(page, 'Fertig').click()
      }
      expect(errors).toEqual([])
    })
  }
}

test('Im Französischen kommt ein Wort ohne Akzent noch einmal', async ({ page }) => {
  const due = { version: 1, cards: { 'bonjour.une-ecole': { level: 4, due: '2020-01-01' } }, lessons: { 'bonjour/1': '2020-01-01' }, days: [] }
  await page.addInitScript((json) => localStorage.setItem('monlingo.progress', json), JSON.stringify(due))
  await page.goto('/MioLingo/fr/')
  await button(page, 'Nur wiederholen').click()
  const answer = async (text: string) => {
    await page.getByLabel('Deine Antwort').fill(text)
    await button(page, 'Prüfen').click()
  }
  await answer('une ecole')
  await expect(page.getByRole('heading', { name: 'Fast, achte auf Akzente' })).toBeVisible()
  await expect(button(page, 'Meine Antwort war auch richtig')).toHaveCount(0)
  await button(page, 'Weiter').click()
  await answer('une école')
  await expect(page.getByRole('heading', { name: 'Richtig', exact: true })).toBeVisible()
})

test.describe('Installiert', () => {
  test.beforeEach(({ page }) =>
    page.addInitScript(() => {
      const original = window.matchMedia.bind(window)
      window.matchMedia = (query) => (query.includes('standalone') ? ({ ...original(query), matches: true } as MediaQueryList) : original(query))
    }),
  )

  test('MioLingo wechselt die Sprache selbst und merkt sie sich', async ({ page }) => {
    const { app, path } = PACKS[0]!
    await page.goto(`${ITALIAN}#/einstellungen`)
    await page.getByRole('link', { name: app }).click()
    await expect(page).toHaveTitle(app)
    await page.goto(ITALIAN)
    await expect(page).toHaveURL(new RegExp(`${path}$`))
    await expect(page).toHaveTitle(app)

    await page.goto(`${path}#/einstellungen`)
    await page.reload()
    await page.getByRole('link', { name: 'MioLingo' }).click()
    await expect(page).toHaveTitle('MioLingo')
    await page.goto(ITALIAN)
    await expect(page).toHaveTitle('MioLingo')
  })

  test('Eine einzeln installierte App führt zu Safari', async ({ page }) => {
    await page.goto(`${PACKS[0]!.path}#/einstellungen`)
    await expect(page.getByRole('link', { name: 'MioLingo' })).toHaveAttribute('href', `x-safari-http://localhost:4173${ITALIAN}`)
  })
})

test('Einstellungen für das Gerät gelten in allen Sprachen', async ({ page }) => {
  await page.goto(ITALIAN)
  await page.evaluate(() => localStorage.setItem('miolingo.antworten', 'bestätigen'))
  await page.goto(`${ITALIAN}#/einstellungen`)
  await page.reload()
  const box = page.getByRole('checkbox', { name: /Prüfen|bestätigen/i })
  await expect(box).toBeChecked()
  await box.uncheck()
  await box.check()
  await page.goto(`${PACKS[0]!.path}#/einstellungen`)
  await expect(box).toBeChecked()
})
