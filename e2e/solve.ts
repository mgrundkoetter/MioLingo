import { statSync } from 'node:fs'
import { expect, type Page } from '@playwright/test'
import { packDir, readUnits } from '../tools/pack.mjs'
import { tokens } from '../src/core/tokens'
import type { UnitSource } from '../src/content/schema'

export const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true })

/** Kennt die Inhalte einer Sprache und löst damit die Übungen. */
export function solver(language: string) {
  const units = readUnits(language) as UnitSource[]
  const words = units.flatMap((u) => [...u.lessons, u.reading]).flatMap((l) => l.words)
  const sentences = units.flatMap((u) => u.lessons.flatMap((l) => l.sentences.map((s) => ({ ...s, audioId: `${u.id}.${s.id}` }))))

  /** Gleiche deutsche Texte gibt es in mehreren Einheiten. Die offene Einheit geht vor. */
  function find<T>(page: Page, pick: (unit: UnitSource) => T[], fits: (item: T) => boolean): T {
    const open = units.filter((u) => page.url().endsWith(`/einheit/${u.id}`))
    return [...open, ...units].flatMap(pick).find(fits)!
  }
  const wordsOf = (u: UnitSource) => [...u.lessons, u.reading].flatMap((l) => l.words)
  const sentencesOf = (u: UnitSource) => u.lessons.flatMap((l) => l.sentences)
  const sizeOf = (audioId: string) => statSync(`${packDir(language)}public/audio/${audioId}.mp3`).size

  /** Größe der Aufnahme, die gerade geübt wird. Daran lässt sich der Satz erkennen. */
  async function heardSize(page: Page) {
    await page.evaluate(() => {
      const { play } = HTMLMediaElement.prototype
      HTMLMediaElement.prototype.play = function () {
        HTMLMediaElement.prototype.play = play
        Object.assign(window, { heard: this.src })
        return play.call(this)
      }
    })
    await button(page, 'Anhören').click()
    const src = await page.waitForFunction(() => (window as unknown as { heard?: string }).heard)
    return src.evaluate(async (url) => (await (await fetch(url!)).blob()).size)
  }

  async function solvePairs(page: Page) {
    const foreign = page.locator(`.column[lang=${language}]`)
    const german = page.locator(`.column:not([lang=${language}])`)
    for (const text of await foreign.locator('button').allTextContents()) {
      const shown = await german.locator('button').allTextContents()
      const { de } = find(page, wordsOf, (w) => w.text === text && shown.includes(w.de))
      await foreign.getByRole('button', { name: text, exact: true }).click()
      await german.getByRole('button', { name: de, exact: true }).click()
    }
    await button(page, 'Weiter').click()
  }

  /** Baut den Satz und tippt auf „Prüfen“. */
  async function answerTiles(page: Page, submit = 'Prüfen') {
    const pool = await page.locator('.pool button').allTextContents()
    const lower = pool.map((t) => t.toLowerCase())
    const prompt = page.locator('.prompt .phrase')
    const german = (await prompt.count()) ? await prompt.textContent() : undefined
    const fitting = sentences.filter((s) => (german ? s.de === german : true) && tokens(s.text).every((t) => lower.includes(t.toLowerCase())))
    const size = !german && fitting.length > 1 ? await heardSize(page) : undefined
    const sentence = size ? fitting.find((s) => sizeOf(s.audioId) === size) : fitting.toSorted((a, b) => tokens(b.text).length - tokens(a.text).length)[0]
    if (!sentence) throw new Error(`Keine Lösung für ${german ?? pool.join(' ')}`)
    for (const token of tokens(sentence.text)) {
      await page.locator('.pool button:enabled').filter({ hasText: new RegExp(`^${token}$`, 'i') }).first().click()
    }
    await button(page, submit).click()
  }

  async function solveTiles(page: Page) {
    await answerTiles(page)
    await expect(page.getByRole('heading', { name: 'Richtig', exact: true })).toBeVisible()
    await button(page, 'Weiter').click()
  }

  async function answerGap(page: Page, submit = 'Prüfen') {
    const german = await page.locator('.prompt p').last().textContent()
    await button(page, find(page, sentencesOf, (s) => s.de === german && !!s.gap).gap![0]!).click()
    await button(page, submit).click()
  }

  async function solveGap(page: Page) {
    await answerGap(page)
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
    else if (heading?.startsWith('Sag es auf')) {
      await button(page, 'Lösung zeigen').click()
      await button(page, 'Ging gut').click()
    } else if (heading?.startsWith('Schreib es auf')) {
      const german = await page.locator('.prompt .phrase').textContent()
      await page.getByLabel('Deine Antwort').fill(find(page, (u) => [...wordsOf(u), ...sentencesOf(u)], (i) => i.de === german).text)
      await button(page, 'Prüfen').click()
      await expect(page.getByRole('heading', { name: 'Richtig', exact: true })).toBeVisible()
      await button(page, 'Weiter').click()
    } else if (heading === 'Schreib, was du hörst') await button(page, 'Kann gerade nicht hören').click()
    else if (await button(page, 'Gleich zur Regel').count()) await button(page, 'Gleich zur Regel').click()
    else return false
    return true
  }

  return { units, words, sentences, answerTiles, answerGap, solvePairs, solveTiles, solveGap, solveStep }
}
