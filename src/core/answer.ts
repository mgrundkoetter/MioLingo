import { language } from '../language'
import { tokens } from './tokens'

export type Verdict = 'correct' | 'accent' | 'wrong'

const normalize = (text: string) => tokens(text).join(' ').toLowerCase()
const unify = (text: string) => language.unify?.(normalize(text)) ?? normalize(text)
const withoutAccents = (text: string) => normalize(text).normalize('NFD').replace(/[\u0300-\u036f']/g, '')

/** "accent" heißt: richtig bis auf Akzente oder Apostrophe. */
export function checkAnswer(given: string, accepted: readonly string[]): Verdict {
  if (!normalize(given)) return 'wrong'
  if (accepted.some((a) => unify(a) === unify(given))) return 'correct'
  if (accepted.some((a) => withoutAccents(a) === withoutAccents(given))) return 'accent'
  return 'wrong'
}

/** Substantive werden mit Artikel gelernt und abgefragt. */
export const needsArticle = ({ kind, text }: { kind: string; text: string }) => kind === 'word' && language.hasArticle(text)
