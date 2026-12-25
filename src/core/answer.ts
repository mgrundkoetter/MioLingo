export type Verdict = 'correct' | 'accent' | 'wrong'

const PUNCTUATION = /[.,!?;:…"“”„«»]/g

const clean = (text: string) => text.normalize('NFC').replace(/[’‘`´]/g, "'").replace(PUNCTUATION, ' ')

/** Wörter eines Satzes ohne Satzzeichen, Apostrophe bleiben erhalten. */
export const tokens = (text: string) => clean(text).split(/\s+/).filter(Boolean)

const normalize = (text: string) => tokens(text).join(' ').toLowerCase()
const withoutAccents = (text: string) => normalize(text).normalize('NFD').replace(/[\u0300-\u036f']/g, '')

/** "accent" heißt: richtig bis auf Akzente oder Apostrophe. */
export function checkAnswer(given: string, accepted: readonly string[]): Verdict {
  if (!normalize(given)) return 'wrong'
  if (accepted.some((a) => normalize(a) === normalize(given))) return 'correct'
  if (accepted.some((a) => withoutAccents(a) === withoutAccents(given))) return 'accent'
  return 'wrong'
}

export type ComparedWord = { word: string; ok: boolean }

/** Markiert, welche erwarteten Wörter in der richtigen Reihenfolge gehört wurden. */
export function compareWords(expected: string, heard: string): ComparedWord[] {
  const a = tokens(expected)
  const b = tokens(heard).map(withoutAccents)
  const same = (i: number, j: number) => withoutAccents(a[i]!) === b[j]

  // Längste gemeinsame Teilfolge ab Position i und j
  const length = Array.from({ length: a.length + 1 }, () => Array<number>(b.length + 1).fill(0))
  for (let i = a.length - 1; i >= 0; i--) {
    for (let j = b.length - 1; j >= 0; j--) {
      length[i]![j] = same(i, j) ? length[i + 1]![j + 1]! + 1 : Math.max(length[i + 1]![j]!, length[i]![j + 1]!)
    }
  }

  let j = 0
  return a.map((word, i) => {
    while (j < b.length && !same(i, j) && length[i]![j + 1] === length[i]![j]) j++
    const ok = j < b.length && same(i, j) && length[i]![j] === length[i + 1]![j + 1]! + 1
    if (ok) j++
    return { word, ok }
  })
}
