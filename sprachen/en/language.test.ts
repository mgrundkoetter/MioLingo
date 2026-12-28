import { describe, expect, it } from 'vitest'
import { units } from '../../src/content'
import { checkAnswer } from '../../src/core/answer'
import { seeded } from '../../src/core/random'
import { buildSession } from '../../src/core/session'
import { emptyProgress } from '../../src/core/progress'

describe('Englische Antworten', () => {
  it.each([
    ["I'm new here.", 'i am new here'],
    ["They aren't listening.", "they're not listening"],
    ["Maths isn't my favourite subject.", 'Maths is not my favourite subject'],
    ["She hasn't got a ruler.", 'She has not got a ruler'],
    ['Ben has got two rulers.', "Ben's got two rulers"],
    ["What's happening?", 'What is happening?'],
    ['She had already left.', "She'd already left"],
    ['We had stayed at home.', "We'd stayed at home"],
    ['I would need help.', "I'd need help"],
    ['I would stay at home.', "I'd stay at home"],
  ])('%s: %s', (expected, given) => {
    expect(checkAnswer(given, [expected])).toBe('correct')
  })

  it('weisen auf einen fehlenden Apostroph hin', () => {
    expect(checkAnswer('Im new here', ["I'm new here."])).toBe('accent')
    expect(checkAnswer('We dont know', ["We don't know."])).toBe('accent')
  })

  it('lassen andere Formen nicht gelten', () => {
    expect(checkAnswer("I'd stay at home", ['I had stayed at home.'])).toBe('wrong')
    expect(checkAnswer('She are my classmate', ['She is my classmate.'])).toBe('wrong')
    expect(checkAnswer("Ben helped he is dad", ['Ben helped his dad.'])).toBe('wrong')
  })
})

it('schreibt „I“ auch auf den Kacheln groß', () => {
  const lessons = units.flatMap((u) => u.lessons)
  const tiles = lessons.flatMap(({ id }, i) => buildSession(units, emptyProgress(), '2027-01-01', { kind: 'lesson', lessonId: id }, seeded(i)).steps).flatMap((s) => (s.type === 'tiles' ? s.tiles : []))
  expect(tiles).toContain('I')
  expect(tiles.filter((t) => t === 'i' || t.startsWith("i'"))).toEqual([])
})
