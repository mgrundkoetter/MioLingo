import type app from '#sprache/app.json'
import { language } from '#sprache/language'

/** Was die Oberfläche über die gelernte Sprache wissen muss. Alles Weitere steht in den Inhalten. */
export type Language = typeof app & {
  greeting: { day: string; evening: string }
  praise: string[]
  done: { passed: string; failed: string }
  sprint: { record: string; over: string }

  /** Steht auf der Startseite, bevor es losgeht. */
  promise: string
  stages: string[]

  /** Satzanfang für das Nacherzählen */
  retell: string

  /** Hinweis, wenn eine Antwort bis auf Zeichen wie Akzente stimmt */
  nearly: string

  /** Akzente zählen als Rechtschreibung. Fehlt einer, kommt die Aufgabe wieder. */
  strictSpelling: boolean

  /** Einzelne Wörter erkennt das Modell schlechter als Sätze, im Französischen vor allem gleich klingende. So viel Nachsicht bekommen sie. */
  wordTolerance: number

  /** Wörter mit Artikel werden auch mit Artikel abgefragt. */
  hasArticle: (word: string) => boolean

  /** Pronomen taugen nicht als falsche Kacheln, weil sie oft auch passen. */
  pronouns: string[]

  /** Wörter, die auch mitten im Satz groß bleiben */
  capitals: string[]

  /** Bringt gleichwertige Schreibweisen auf eine Form, zum Beispiel Kurzformen. Der Text ist schon klein geschrieben. */
  unify?: (text: string) => string
}

const apps = import.meta.glob<typeof app>('/sprachen/*/app.json', { eager: true, import: 'default' })

export const otherApps = Object.values(apps).filter(({ code }) => code !== language.code).sort((a, b) => a.language.localeCompare(b.language))

export { language }
