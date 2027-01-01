import type { Language } from '../../src/language'
import app from './app.json'

export const language: Language = {
  ...app,
  greeting: { day: 'Buongiorno!', evening: 'Buonasera!' },
  praise: ['Esatto!', 'Perfetto!', 'Giusto!', 'Ottimo!', 'Benissimo!'],
  done: { passed: 'Ben fatto!', failed: 'Quasi!' },
  sprint: { record: 'Nuovo record!', over: 'Tempo scaduto!' },
  promise: 'Mit jeder Lektion legst du eine neue Fliese. So entstehen nach und nach Bilder aus Italien.',
  stages: ['Auffrischen', 'Alltag', 'Erzählen', 'Vertiefen'],
  retell: 'Ho sentito che …',
  nearly: 'Richtig, achte auf Akzente und Apostrophe',
  strictSpelling: false,
  wordTolerance: 0,
  hasArticle: (word) => /^((il|lo|la|i|gli|le) |l')/.test(word),
  pronouns: ['io', 'tu', 'lui', 'lei', 'noi', 'voi', 'loro'],
  capitals: [],
}
