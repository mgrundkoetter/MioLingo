import { useState } from 'react'
import type { Listening } from '../../content'
import { playAudio, playRecording, stopAudio } from '../../platform/audio'
import { focusOnMount, ListenButton, Recorder, SoundError } from '../controls'
import { useRecorder, useSequence } from '../hooks'
import { Question } from './Question'

type Stage = 'first' | 'gist' | 'second' | 'details' | 'retell' | 'text'

/** Hörverstehen: das Ganze, dann Einzelheiten, dann mit eigenen Worten. Der Text kommt erst am Schluss. */
export function ListeningStep({ scene, onDone }: { scene: Listening; onDone: () => void }) {
  const [stage, setStage] = useState<Stage>('first')
  const [detail, setDetail] = useState(0)

  if (stage === 'gist') return <Question question={scene.gist} onNext={() => setStage('second')} />
  if (stage === 'details') {
    const last = detail === scene.details.length - 1
    return <Question key={detail} question={scene.details[detail]!} onNext={() => (last ? setStage('retell') : setDetail(detail + 1))} />
  }
  if (stage === 'retell') return <Retell points={scene.points} onNext={() => setStage('text')} />
  if (stage === 'text') return <Transcript scene={scene} onDone={onDone} />
  return <Listen key={stage} scene={scene} again={stage === 'second'} onNext={() => setStage(stage === 'first' ? 'gist' : 'details')} />
}

/** Vor dem zweiten Hören stehen die Fragen schon da, damit man gezielt zuhört. */
function Listen({ scene, again, onNext }: { scene: Listening; again: boolean; onNext: () => void }) {
  const { line, heard, failed, listen } = useSequence(scene.lines)
  return (
    <>
      <div>
        <h1 ref={again ? focusOnMount : undefined} tabIndex={-1}>
          {again ? 'Hör noch einmal genau hin' : scene.title}
        </h1>
        <p>{again ? 'Achte diesmal auf diese Fragen:' : scene.setting}</p>
      </div>

      {again ? (
        <ul className="cues">
          {scene.details.map(({ q }) => (
            <li key={q}>{q}</li>
          ))}
        </ul>
      ) : (
        <p>Hör erst einmal nur zu. Es reicht, wenn du grob verstehst, worum es geht.</p>
      )}

      <div className="player large">
        <ListenButton label="Anhören" onClick={() => void listen()} />
      </div>
      <progress value={line === undefined ? (heard ? 1 : 0) : line / scene.lines.length} max={1} aria-label="Fortschritt beim Hören" />
      {failed && <SoundError />}

      <button
        className="btn primary bottom"
        disabled={!heard && !failed}
        onClick={() => {
          stopAudio()
          onNext()
        }}
      >
        {again ? 'Zu den Fragen' : 'Zur Frage'}
      </button>
    </>
  )
}

function Retell({ points, onNext }: { points: string[]; onNext: () => void }) {
  const [shown, setShown] = useState(false)
  const recorder = useRecorder((url) => void playRecording(url))
  const recording = recorder.state !== 'idle'
  return (
    <>
      <div>
        <h1 ref={focusOnMount} tabIndex={-1}>
          Was wurde gesagt?
        </h1>
        <p>Erzähl laut auf Deutsch, was du verstanden hast. Wenn du magst, nimm dich dabei auf.</p>
      </div>

      {!shown && <Recorder recorder={recorder} />}
      {shown && (
        <section>
          <h2>Was davon hattest du?</h2>
          {points.map((point) => (
            <label key={point} className="check">
              <input type="checkbox" />
              {point}
            </label>
          ))}
        </section>
      )}

      <button
        className="btn primary bottom"
        disabled={recording}
        onClick={() => {
          stopAudio()
          if (shown) onNext()
          else setShown(true)
        }}
      >
        {shown ? 'Text zeigen' : 'Kernpunkte zeigen'}
      </button>
    </>
  )
}

function Transcript({ scene, onDone }: { scene: Listening; onDone: () => void }) {
  const [failed, setFailed] = useState(false)
  return (
    <>
      <div>
        <h1 ref={focusOnMount} tabIndex={-1}>
          Zum Nachlesen
        </h1>
        <p>Tippe einen Satz an, um ihn zu hören.</p>
      </div>
      <ol className="rows story">
        {scene.lines.map((l) => (
          <li key={l.audioId}>
            <button onClick={() => void playAudio(l.audioId).then((ok) => setFailed(!ok))}>
              <span className="italian" lang="it">
                {l.it}
              </span>
              <span className="small">{l.de}</span>
            </button>
          </li>
        ))}
      </ol>
      {failed && <SoundError />}
      <button
        className="btn primary bottom"
        onClick={() => {
          stopAudio()
          onDone()
        }}
      >
        Fertig
      </button>
    </>
  )
}
