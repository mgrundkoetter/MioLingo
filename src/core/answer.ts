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

/** Substantive werden mit Artikel gelernt und abgefragt. */
export const needsArticle = ({ kind, it }: { kind: string; it: string }) => kind === 'word' && /^((il|lo|la|i|gli|le) |l')/.test(it)
