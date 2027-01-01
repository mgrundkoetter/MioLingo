import type { Language } from '../../src/language'
import app from './app.json'

export const language: Language = {
  ...app,
  greeting: { day: '¡Buenos días!', evening: '¡Buenas tardes!' },
  praise: ['¡Muy bien!', '¡Perfecto!', '¡Genial!', '¡Estupendo!', '¡Eso es!'],
  done: { passed: '¡Bien hecho!', failed: '¡Casi!' },
  sprint: { record: '¡Nuevo récord!', over: '¡Se acabó el tiempo!' },
  promise: 'Mit jeder Lektion legst du eine neue Fliese. So reist du nach und nach durch Länder, in denen man Spanisch spricht.',
  stages: ['Spanien', 'Mexiko', 'Peru', 'Argentinien'],
  retell: 'He oído que …',
  nearly: 'Richtig, achte auf Akzente und Tilde',
  strictSpelling: false,
  wordTolerance: 2,
  hasArticle: (word) => /^(el|la|los|las|un|una) /.test(word) && word !== 'un poco',
  pronouns: ['yo', 'tú', 'él', 'ella', 'usted', 'nosotros', 'nosotras', 'vosotros', 'vosotras', 'ellos', 'ellas', 'ustedes'],
  capitals: [],
}
