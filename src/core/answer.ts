import { language } from '../language'
import { tokens } from './tokens'

export type Verdict = 'correct' | 'accent' | 'wrong'

const normalize = (text: string) => tokens(text).join(' ').toLowerCase()
const unify = (text: string) => language.unify?.(normalize(text)) ?? normalize(text)
const withoutAccents = (text: string) =>
  normalize(text)
    .normalize('NFD')
    .replace(/[\u0300-\u036f']/g, '')
    .replaceAll('œ', 'oe')
    .replaceAll('-', ' ')

/** "accent" heißt: richtig bis auf Akzente, Apostrophe oder Bindestriche. */
export function checkAnswer(given: string, accepted: readonly string[]): Verdict {
  if (!normalize(given)) return 'wrong'
  if (accepted.some((a) => unify(a) === unify(given))) return 'correct'
  if (accepted.some((a) => withoutAccents(a) === withoutAccents(given))) return 'accent'
  return 'wrong'
}

/** Ob die Antwort gilt, hängt bei fehlenden Zeichen von der Sprache ab. Der Schulpfad ist immer streng. */
export const isAccepted = (verdict: Verdict, strict = language.strictSpelling) => verdict === 'correct' || (verdict === 'accent' && !strict)

/** Substantive werden mit Artikel gelernt und abgefragt. */
export const needsArticle = ({ kind, text }: { kind: string; text: string }) => kind === 'word' && language.hasArticle(text)
