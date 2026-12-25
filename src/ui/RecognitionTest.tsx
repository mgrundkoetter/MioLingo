import { useState } from 'react'
import { units } from '../content'
import { compareWords } from '../core/answer'
import { canRecognize, recognize, type Recognition } from '../platform/recognition'
import { startRecording } from '../platform/recorder'
import { Player, Words } from './controls'

const sentences = units.flatMap((u) => u.lessons).flatMap((l) => l.sentences)

/** Mischt kurze und lange Sätze aus allen Einheiten. */
const PICKS = [0, 13, 33, 50, 61, 75, 96, 117].map((i) => sentences[i % sentences.length]!)

type Attempt = Recognition & { expected: string; seconds: number; recorded: string }

const standalone = () => window.matchMedia('(display-mode: standalone)').matches

const report = (attempts: Attempt[]) =>
  [
    `Spracherkennung ${canRecognize() ? 'vorhanden' : 'fehlt'}, ${standalone() ? 'installierte App' : 'Browser'}`,
    navigator.userAgent,
    ...attempts.map(
      (a) =>
        `Soll: ${a.expected} | Gehört: ${a.alternatives.map((x) => `${x.transcript} (${x.confidence.toFixed(2)})`).join(' / ') || '–'} | ${
          a.error ?? 'ok'
        } | ${a.seconds.toFixed(1)} s | Aufnahme: ${a.recorded}`,
    ),
  ].join('\n')

export function RecognitionTest() {
  const [index, setIndex] = useState(0)
  const [parallel, setParallel] = useState(false)
  const [busy, setBusy] = useState(false)
  const [attempts, setAttempts] = useState<Attempt[]>([])
  const [copied, setCopied] = useState('')
  const item = PICKS[index]!

  const run = async () => {
    setBusy(true)
    setCopied('')
    let recorded = 'aus'
    const recording = parallel ? await startRecording().catch((e: unknown) => void (recorded = `Fehler ${String(e)}`)) : undefined
    const started = performance.now()
    const result = await recognize()
    const seconds = (performance.now() - started) / 1000
    if (recording) {
      const url = await recording.stop()
      recorded = `${(await (await fetch(url)).blob()).size} Bytes`
      URL.revokeObjectURL(url)
    }
    setAttempts((list) => [{ ...result, expected: item.it, seconds, recorded }, ...list])
    setBusy(false)
  }

  const copy = () =>
    navigator.clipboard.writeText(report(attempts)).then(
      () => setCopied('Kopiert.'),
      () => setCopied('Kopieren ging nicht.'),
    )

  return (
    <main className="page">
      <header className="hero">
        <nav className="topbar">
          <a href="#/einstellungen">Zurück</a>
        </nav>
        <div>
          <h1>Spracherkennung testen</h1>
          <p>Sprich jeden Satz einmal richtig und einmal absichtlich falsch. So zeigt sich, ob die Erkennung etwas taugt.</p>
        </div>
      </header>

      <section>
        <p>
          {canRecognize() ? 'Dieses Gerät bietet eine Spracherkennung an.' : 'Hier gibt es keine Spracherkennung.'}{' '}
          {standalone() ? 'Du testest in der installierten App.' : 'Du testest im Browser. Entscheidend ist der Test in der installierten App.'}
        </p>
        <p className="small">Deine Stimme kann dabei zur Erkennung an Apple geschickt werden.</p>
      </section>

      <section>
        <p className="phrase italian" lang="it">
          {item.it}
        </p>
        <p>{item.de}</p>
        <Player itemId={item.id} />
        <label className="check">
          <input type="checkbox" checked={parallel} onChange={(e) => setParallel(e.target.checked)} />
          Gleichzeitig aufnehmen
        </label>
        <button className="btn primary" disabled={busy || !canRecognize()} onClick={() => void run()}>
          {busy ? 'Ich höre zu' : 'Sprechen'}
        </button>
        <button className="btn" disabled={busy} onClick={() => setIndex((index + 1) % PICKS.length)}>
          Nächster Satz
        </button>
      </section>

      {attempts.length > 0 && (
        <section aria-live="polite">
          <h2>Ergebnisse</h2>
          <ul className="rows">
            {attempts.map((attempt, i) => (
              <li key={attempts.length - i} className="attempt">
                <Words words={compareWords(attempt.expected, attempt.alternatives[0]?.transcript ?? '')} />
                <p>{attempt.alternatives[0] ? `Gehört: ${attempt.alternatives[0].transcript}` : `Kein Ergebnis: ${attempt.error}`}</p>
              </li>
            ))}
          </ul>
          <button className="btn" onClick={() => void copy()}>
            Ergebnisse kopieren
          </button>
          {copied && <p>{copied}</p>}
        </section>
      )}
    </main>
  )
}
