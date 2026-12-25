type Alternative = { transcript: string; confidence: number }
type ResultEvent = { results: ArrayLike<ArrayLike<Alternative>> }

type Recognizer = {
  lang: string
  maxAlternatives: number
  onresult: ((event: ResultEvent) => void) | null
  onerror: ((event: { error: string }) => void) | null
  onend: (() => void) | null
  start: () => void
  abort: () => void
}

type RecognizerWindow = { SpeechRecognition?: new () => Recognizer; webkitSpeechRecognition?: new () => Recognizer }

const constructor = () => {
  const w = window as RecognizerWindow
  return w.SpeechRecognition ?? w.webkitSpeechRecognition
}

export const canRecognize = () => !!constructor()

export type Recognition = { alternatives: Alternative[]; error?: string }

/** Ohne Zeitgrenze könnte die Erkennung in installierten Apps stumm hängen bleiben. */
const TIMEOUT = 12_000

export function recognize(): Promise<Recognition> {
  const Constructor = constructor()
  if (!Constructor) return Promise.resolve({ alternatives: [], error: 'nicht vorhanden' })

  return new Promise((resolve) => {
    const recognizer = new Constructor()
    recognizer.lang = 'it-IT'
    recognizer.maxAlternatives = 3

    const finish = (result: Recognition) => {
      clearTimeout(timer)
      resolve(result)
    }
    const timer = setTimeout(() => {
      finish({ alternatives: [], error: 'keine Antwort' })
      recognizer.abort()
    }, TIMEOUT)

    recognizer.onresult = (event) =>
      finish({ alternatives: Array.from(event.results[0] ?? [], ({ transcript, confidence }) => ({ transcript, confidence })) })
    recognizer.onerror = (event) => finish({ alternatives: [], error: event.error })
    recognizer.onend = () => finish({ alternatives: [], error: 'nichts verstanden' })

    try {
      recognizer.start()
    } catch (error) {
      finish({ alternatives: [], error: String(error) })
    }
  })
}
