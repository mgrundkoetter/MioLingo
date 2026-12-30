import { expect } from '@playwright/test'
import { button } from './solve'
import { test } from './test'

const APP = '/MioLingo/en/'

test('Schulpfad: Thema wählen, Lektion beginnen, Pfad wechseln', async ({ page }) => {
  await page.goto(APP)
  await button(page, 'Für die Schule lernen').click()
  await expect(page.locator('h1')).toHaveText('Was macht ihr gerade?')
  await page.getByText('simple past', { exact: false }).first().click()
  await button(page, 'Das machen wir gerade').click()

  await expect(page.getByText('Ihr macht gerade simple past.')).toBeVisible()
  await expect(page.getByText('Mein Wochenende, Lektion 1')).toBeVisible()
  await page.reload()
  await expect(page.getByText('Ihr macht gerade simple past.')).toBeVisible()
  await page.getByRole('button', { name: 'Sitzung starten' }).click()
  await expect(page.getByRole('progressbar')).toBeVisible()

  await page.goto(`${APP}#/einstellungen`)
  await page.reload()
  await button(page, 'Reise und Alltag').click()
  await expect(button(page, 'Reise und Alltag')).toHaveAttribute('aria-pressed', 'true')
  await page.goto(`${APP}#/`)
  await expect(page.getByText('Im Unterricht')).toHaveCount(0)
})

test('Schulpfad: ein Thema vor der Klassenarbeit üben', async ({ page }) => {
  const lessons = { 'my-school/1': '2026-12-01', 'my-school/2': '2026-12-01' }
  await page.addInitScript((json) => localStorage.setItem('mylingo.progress', json), JSON.stringify({ version: 1, cards: {}, lessons, days: [], path: 'school' }))
  await page.goto(`${APP}#/themen`)
  await page.reload()
  await page.getByText('be und have got').click()
  const practice = page.getByRole('button', { name: 'Für die Arbeit üben' }).filter({ visible: true })
  await practice.click()
  await expect(page.getByRole('progressbar')).toBeVisible()
})

for (const [path, storage, grade, topic] of [
  ['/MioLingo/it/', 'miolingo', 'Klasse 8', 'trapassato prossimo'],
  ['/MioLingo/fr/', 'monlingo', 'Klasse 8', 'imparfait'],
  ['/MioLingo/es/', 'milingo', 'Klasse 6', 'Ordnungszahlen'],
] as const) {
  test(`Schulpfad unter ${path}: Klasse und Thema wählen`, async ({ page }) => {
    await page.goto(path)
    await button(page, 'Für die Schule lernen').click()
    await button(page, grade).click()
    await page.getByText(topic).first().click()
    await button(page, 'Das machen wir gerade').click()
    await expect(page.getByText('Ihr macht gerade')).toContainText(topic)
    expect(await page.evaluate((key) => JSON.parse(localStorage.getItem(key)!).path, `${storage}.progress`)).toBe('school')
  })
}
