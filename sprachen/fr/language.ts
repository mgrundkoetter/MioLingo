import type { Language } from '../../src/language'
import app from './app.json'

export const language: Language = {
  ...app,
  greeting: { day: 'Bonjour\u202f!', evening: 'Bonsoir\u202f!' },
  praise: ['Bravo\u202f!', 'Super\u202f!', 'Très bien\u202f!', 'Génial\u202f!', 'Parfait\u202f!'],
  done: { passed: 'Bien joué\u202f!', failed: 'Presque\u202f!' },
  sprint: { record: 'Nouveau record\u202f!', over: 'C’est fini\u202f!' },
  promise: 'Mit jeder Lektion legst du eine neue Fliese. So reist du nach und nach durch Länder, in denen man Französisch spricht.',
  stages: ['Frankreich', 'Belgien', 'Schweiz', 'Kanada'],
  retell: 'J’ai entendu que …',
  nearly: 'Fast, achte auf Akzente, Apostroph und Bindestrich',
  strictSpelling: true,
  wordTolerance: 3,
  hasArticle: (word) => /^((le|la|les|un|une) |l')/.test(word) && word !== 'un peu',
  pronouns: ['je', 'tu', 'il', 'elle', 'on', 'nous', 'vous', 'ils', 'elles'],
  capitals: [],
  unify: (text) => text.replaceAll('œ', 'oe'),
}
