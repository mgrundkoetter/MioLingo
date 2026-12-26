import { useState } from 'react'
import { units } from '../content'
import { rate, type Rating, type SpokenWord } from '../core/pronunciation'
import { isInstalled } from '../platform/install'
import { loadPronunciation, scorePronunciation } from '../platform/pronunciation'
import { BackLink, Player, Recorder } from './controls'
import { useRecorder } from './hooks'

const sentences = units.flatMap((u) => u.lessons).flatMap((l) => l.sentences)

/** Mischt kurze und lange Sätze aus allen Einheiten. */
const PICKS = [0, 13, 33, 50, 61, 75, 96, 117].map((i) => sentences[i % sentences.length]!)

const RATINGS: Record<Rating, string> = { clear: 'gut', unclear: 'undeutlich', missed: 'nicht erkannt' }

type Attempt = { expected: string; words: SpokenWord[]; seconds: number; error?: string }

const describe = ({ words, error }: Attempt) => {
  if (error) return `Fehler: ${error}`
  return words.length ? words.map((w) => `${w.word} ${w.score.toFixed(1)}`).join(' ') : 'nichts gehört'
}

const report = (loaded: number, attempts: Attempt[]) =>
  [
    `Aussprache, ${isInstalled() ? 'installierte App' : 'Browser'}, Modell bereit nach ${loaded.toFixed(1)} s`,
    navigator.userAgent,
    ...attempts.map((a) => `Soll: ${a.expected} | ${describe(a)} | ${a.seconds.toFixed(1)} s`),
  ].join('\n')

const secondsSince = (start: number) => (performance.now() - start) / 1000

export function PronunciationTest() {
  const [index, setIndex] = useState(0)
  const [progress, setProgress] = useState<number>()
  const [loaded, setLoaded] = useState<number>()
  const [failure, setFailure] = useState('')
  const [busy, setBusy] = useState(false)
  const [attempts, setAttempts] = useState<Attempt[]>([])
  const [copied, setCopied] = useState('')
  const item = PICKS[index]!

  const load = async () => {
    const start = performance.now()
    setFailure('')
    setProgress(0)
    try {
      await loadPronunciation(setProgress)
      setLoaded(secondsSince(start))
    } catch (error) {
      setFailure(String(error))
    }
    setProgress(undefined)
  }

  const assess = async (url: string) => {
    const start = performance.now()
    setBusy(true)
    setCopied('')
    const result = await scorePronunciation(url, item.it).then(
      (words) => ({ words }),
      (error: unknown) => ({ words: [], error: String(error) }),
    )
    setAttempts((list) => [{ ...result, expected: item.it, seconds: secondsSince(start) }, ...list])
    setBusy(false)
  }
  const recorder = useRecorder((url) => void assess(url))

  const copy = () =>
    navigator.clipboard.writeText(report(loaded ?? 0, attempts)).then(
      () => setCopied('Kopiert.'),
      () => setCopied('Kopieren ging nicht.'),
    )

  return (
    <main className="page">
      <header className="hero">
        <BackLink />
        <div>
          <h1>Aussprache testen</h1>
          <p>Sprich jeden Satz einmal richtig und einmal mit einem absichtlich falschen Wort.</p>
        </div>
      </header>

      {loaded === undefined ? (
        <section>
          <p>Dafür lädt dein iPhone einmalig rund 90 MB, am besten im WLAN. Das Modell kommt von Hugging Face, deine Aufnahmen bleiben auf dem Gerät.</p>
          {progress === undefined ? (
            <button className="btn primary" onClick={() => void load()}>
              Modell laden
            </button>
          ) : (
            <>
              <progress value={progress} max={100} aria-label="Modell lädt" />
              <p className="small">{progress < 100 ? `${Math.round(progress)} % geladen` : 'Wird vorbereitet'}</p>
            </>
          )}
          {failure && <p role="alert">Das Laden hat nicht geklappt: {failure}</p>}
        </section>
      ) : (
        <section>
          <p className="phrase italian" lang="it">
            {item.it}
          </p>
          <p>{item.de}</p>
          <Player itemId={item.id} />
          <Recorder recorder={recorder} />
          <p role="status">{busy && 'Ich höre es mir an'}</p>
          <button className="btn" disabled={busy || recorder.state !== 'idle'} onClick={() => setIndex((index + 1) % PICKS.length)}>
            Nächster Satz
          </button>
        </section>
      )}

      {attempts.length > 0 && (
        <section aria-live="polite">
          <h2>Ergebnisse</h2>
          <ul className="rows">
            {attempts.map((attempt, i) => (
              <li key={attempts.length - i} className="attempt">
                {attempt.words.length > 0 ? (
                  <p className="phrase italian" lang="it">
                    {attempt.words.map(({ word, score }, k) => (
                      <span key={k}>
                        <span className={rate(score)}>{word}</span>
                        {rate(score) !== 'clear' && (
                          <span className="visually-hidden" lang="de">
                            {' '}
                            ({RATINGS[rate(score)]})
                          </span>
                        )}{' '}
                      </span>
                    ))}
                  </p>
                ) : (
                  <p>{attempt.error ? 'Die Bewertung hat nicht geklappt.' : 'Ich habe nichts gehört.'}</p>
                )}
                <p className="small">{attempt.seconds.toFixed(1)} Sekunden</p>
              </li>
            ))}
          </ul>
          <p className="small">Grün ist gut, gewellt unterstrichen ist undeutlich, rot wurde nicht erkannt.</p>
          <button className="btn" onClick={() => void copy()}>
            Ergebnisse kopieren
          </button>
          {copied && <p>{copied}</p>}
        </section>
      )}
    </main>
  )
}
