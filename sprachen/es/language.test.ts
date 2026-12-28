import { readdirSync, readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { checkAnswer, isAccepted, needsArticle } from '../../src/core/answer'
import { hint } from '../../src/core/pronunciation'
import { packDir } from '../../tools/pack.mjs'

describe('Spanische Antworten', () => {
  it.each([
    ['¿Cómo te llamas?', 'cómo te llamas'],
    ['¡Hola, Mateo!', 'Hola Mateo'],
  ])('brauchen keine Satzzeichen: %s', (expected, given) => {
    expect(checkAnswer(given, [expected])).toBe('correct')
  })

  it.each([
    ['¿Qué tal?', 'que tal'],
    ['Mañana voy a Sevilla.', 'Manana voy a Sevilla'],
  ])('gelten auch ohne Akzent, aber mit Hinweis: %s', (expected, given) => {
    const verdict = checkAnswer(given, [expected])
    expect(verdict).toBe('accent')
    expect(isAccepted(verdict)).toBe(true)
  })

  it('unterscheiden die Verbformen', () => {
    expect(checkAnswer('Tú habla español', ['Tú hablas español.'])).toBe('wrong')
  })
})

it('fragt Substantive mit Artikel ab', () => {
  const check = (text: string) => needsArticle({ kind: 'word', text })
  expect(['el agua', 'una cerveza', 'las gafas'].every(check)).toBe(true)
  expect(['un poco', 'lejos', 'hasta luego'].some(check)).toBe(false)
})

it('nennt im Hinweis zur Aussprache nur das Wort', () => {
  const words = ['¿Dónde', 'está', 'Lucía?'].map((word, i) => ({ word, score: i ? 0 : -4 }))
  expect(hint(words)).toBe('Achte noch auf: Dónde')
})

it('öffnet Fragen und Ausrufe mit ¿ und ¡', () => {
  const units = readdirSync(`${packDir()}units`).map((file) => `units/${file}`)
  const texts = [...units, 'exams.yaml', 'figures.yaml'].flatMap((file) =>
    [...readFileSync(`${packDir()}${file}`, 'utf8').matchAll(/\bes: (?:"([^"]*)"|([^,\n]*))/g)].map((m) => m[1] ?? m[2] ?? ''),
  )
  const count = (text: string, sign: string) => text.split(sign).length
  expect(texts.length).toBeGreaterThan(0)
  expect(texts.filter((t) => count(t, '¿') !== count(t, '?') || count(t, '¡') !== count(t, '!'))).toEqual([])
})
