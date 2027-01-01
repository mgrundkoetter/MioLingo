import type { Language } from '../../src/language'
import app from './app.json'

/** Vor einem Partizip steht 'd für had. Mehrdeutige wie come oder put bleiben bei would. */
const HAD = /'d (?=(?:(?:already|always|just|never|only) )?(?!(?:need|feed|speed|proceed|succeed)\b)(?:[a-z]+ed|been|broken|caught|done|eaten|fallen|flown|forgotten|found|given|gone|had|heard|known|learnt|left|lost|made|met|seen|slept|spent|stolen|taken|thought|told|written)\b)/g

/** Kurzformen und ihre langen Formen gelten als gleich. */
const LONG_FORMS: [RegExp, string][] = [
  [/\bcan't\b/g, 'can not'],
  [/\bcannot\b/g, 'can not'],
  [/\bwon't\b/g, 'will not'],
  [/n't\b/g, ' not'],
  [/'m\b/g, ' am'],
  [/'re\b/g, ' are'],
  [/'ve\b/g, ' have'],
  [/'ll\b/g, ' will'],
  [HAD, ' had '],
  [/'d\b/g, ' would'],
  [/'s got\b/g, ' has got'],
  [/\b(he|she|it|that|there|here|what|where|who|how|when|why|name)'s\b/g, '$1 is'],
]

export const language: Language = {
  ...app,
  greeting: { day: 'Good morning!', evening: 'Good evening!' },
  praise: ['Brilliant!', 'Well done!', 'Spot on!', 'Great!', 'Perfect!'],
  done: { passed: 'Well done!', failed: 'Nearly!' },
  sprint: { record: 'New record!', over: 'Time’s up!' },
  promise: 'Mit jeder Lektion legst du eine neue Fliese. So reist du nach und nach durch Länder, in denen man Englisch spricht.',
  stages: ['Großbritannien', 'Irland', 'USA', 'Australien'],
  retell: 'I heard that …',
  nearly: 'Richtig, achte auf den Apostroph',
  strictSpelling: false,
  wordTolerance: 0,
  hasArticle: () => false,
  pronouns: ['i', 'you', 'he', 'she', 'it', 'we', 'they'],
  capitals: ['I', "I'm", "I've", "I'll", "I'd"],
  unify: (text) => LONG_FORMS.reduce((result, [short, long]) => result.replace(short, long), text),
}
