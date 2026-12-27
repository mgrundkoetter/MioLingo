import { expect, test } from '@playwright/test'
import { solver } from './solve'

const ITALIAN = '/MioLingo/'
const ENGLISH = '/MioLingo/en/'

const { units, solveStep } = solver('en')

test('Englisch ist eine eigene App mit eigenem Lernstand', async ({ page }) => {
  await page.goto(ENGLISH)
  await expect(page).toHaveTitle('MyLingo')
  await expect(page.locator('h1')).toHaveText(/Good (morning|evening)!/)
  await page.getByRole('button', { name: 'Sitzung starten' }).click()
  await expect(page.getByText('classmate')).toBeVisible()
  await page.evaluate(() => localStorage.setItem('mylingo.progress', JSON.stringify({ version: 1, cards: {}, lessons: { 'my-school/1': '2026-12-01' }, days: [] })))

  await page.goto(ITALIAN)
  await expect(page).toHaveTitle('MioLingo')
  expect(await page.evaluate(() => localStorage.getItem('miolingo.progress') ?? '')).not.toContain('my-school')
  await page.goto(`${ITALIAN}#/einstellungen`)
  await page.getByRole('link', { name: 'MyLingo öffnen' }).click()
  await expect(page).toHaveTitle('MyLingo')
  await expect(page.getByText('Meine Schule, Lektion 2')).toBeVisible()
})

test('Die italienische App lässt die englische Adresse in Ruhe', async ({ page }) => {
  await page.goto(ITALIAN)
  await page.evaluate(() => navigator.serviceWorker.ready)
  await page.reload()
  await expect.poll(() => page.evaluate(() => !!navigator.serviceWorker.controller)).toBe(true)
  await page.goto(ENGLISH)
  await expect(page).toHaveTitle('MyLingo')
})

test('Ein Backup der anderen Sprache wird abgelehnt', async ({ page }) => {
  await page.goto(`${ENGLISH}#/einstellungen`)
  const backup = JSON.stringify({ version: 1, cards: {}, lessons: { 'al-bar/1': '2026-12-01' }, days: [] })
  await page.locator('input[type=file]').setInputFiles({ name: 'b.json', mimeType: 'application/json', buffer: Buffer.from(backup) })
  await expect(page.getByText('gehört zu einer anderen Sprache')).toBeVisible()
})

for (const unit of units) {
  test(`Alle Lektionen von „${unit.title}“ lassen sich lösen`, async ({ page }) => {
    test.slow()
    const errors: string[] = []
    page.on('pageerror', (error) => errors.push(error.message))
    for (const number of unit.lessons.keys()) {
      await page.goto(`${ENGLISH}#/einheit/${unit.id}`)
      await page.getByRole('button', { name: new RegExp(`Lektion ${number + 1}`) }).click()
      while (await solveStep(page));
      await expect(page.locator('h1')).toHaveText('Well done!')
      await page.getByRole('button', { name: 'Fertig', exact: true }).click()
    }
    expect(errors).toEqual([])
  })
}
