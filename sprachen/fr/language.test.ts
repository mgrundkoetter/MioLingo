import { readdirSync, readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { checkAnswer, isAccepted, needsArticle } from '../../src/core/answer'
import { spokenWords } from '../../src/core/pronunciation'
import { packDir } from '../../tools/pack.mjs'

describe('Französische Antworten', () => {
  it.each([
    ['Tu es Malik\u202f?', 'tu es malik'],
    ['Ma sœur est petite.', 'Ma soeur est petite'],
    ["J'habite à Berlin.", 'J’habite à Berlin'],
  ])('%s: %s', (expected, given) => {
    expect(checkAnswer(given, [expected])).toBe('correct')
  })

  it.each([
    ["L'école est grande.", "L'ecole est grande"],
    ["J'ai douze ans.", 'Jai douze ans'],
    ['Léa aime son grand-père.', 'Léa aime son grand père'],
    ['un œuf', 'un òeuf'],
  ])('verlangen die genaue Schreibung: %s', (expected, given) => {
    const verdict = checkAnswer(given, [expected])
    expect(verdict).toBe('accent')
    expect(isAccepted(verdict)).toBe(false)
  })

  it('unterscheiden die Verbformen', () => {
    expect(checkAnswer('Tu habite où', ['Tu habites où\u202f?'])).toBe('wrong')
  })
})

it('fragt Substantive mit Artikel ab', () => {
  const check = (text: string) => needsArticle({ kind: 'word', text })
  expect(['le lait', 'une école', 'les vacances', 'un an'].every(check)).toBe(true)
  expect(['un peu', 'loin', 'au revoir'].some(check)).toBe(false)
})

it('zählt Satzzeichen bei der Aussprache nicht als Wort', () => {
  expect(spokenWords('Tu habites où\u202f?')).toEqual(['Tu', 'habites', 'où?'])
})

it('setzt vor ? und ! das schmale geschützte Leerzeichen', () => {
  const units = readdirSync(`${packDir()}units`).map((file) => `units/${file}`)
  const french = [...units, 'figures.yaml'].flatMap((file) => readFileSync(`${packDir()}${file}`, 'utf8').split('\n')).filter((line) => /\bfr: /.test(line))
  expect(french.filter((line) => / [?!;]/.test(line) || /\bfr: "[^"]*[^\s?!][?!]/.test(line))).toEqual([])
})
