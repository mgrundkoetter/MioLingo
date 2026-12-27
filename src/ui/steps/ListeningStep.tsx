import { useState } from 'react'
import type { Listening } from '../../content'
import { playRecording, stopAudio } from '../../platform/audio'
import { focusOnMount, Recorder } from '../controls'
import { useRecorder } from '../hooks'
import { Listen, QuestionPreview } from './Listen'
import { Question, QuestionList } from './Question'
import { Transcript } from './Transcript'
import { language } from '../../language'

type Stage = 'first' | 'gist' | 'second' | 'details' | 'retell' | 'text'

/** Hörverstehen: das Ganze, dann Einzelheiten, dann mit eigenen Worten. Der Text kommt erst am Schluss. */
export function ListeningStep({ scene, onDone }: { scene: Listening; onDone: () => void }) {
  const [stage, setStage] = useState<Stage>('first')

  if (stage === 'gist') return <Question question={scene.gist} onNext={() => setStage('second')} />
  if (stage === 'details') return <QuestionList questions={scene.details} onDone={() => setStage('retell')} />
  if (stage === 'retell') return <Retell scene={scene} onNext={() => setStage('text')} />
  if (stage === 'text') return <Transcript lines={scene.lines} onDone={onDone} />

  // Vor dem zweiten Hören stehen die Fragen schon da, damit man gezielt zuhört.
  if (stage === 'second') {
    return (
      <Listen key={stage} title="Hör noch einmal genau hin" text="Achte diesmal auf diese Fragen:" figure={scene.figure} lines={scene.lines} next="Zu den Fragen" onNext={() => setStage('details')}>
        <QuestionPreview questions={scene.details} />
      </Listen>
    )
  }
  return (
    <Listen key={stage} title={scene.title} text={scene.setting} figure={scene.figure} lines={scene.lines} next="Zur Frage" onNext={() => setStage('gist')}>
      <p>Hör erst einmal nur zu. Es reicht, wenn du grob verstehst, worum es geht.</p>
    </Listen>
  )
}

function Retell({ scene, onNext }: { scene: Listening; onNext: () => void }) {
  const [shown, setShown] = useState(false)
  const recorder = useRecorder((url) => void playRecording(url))
  const recording = recorder.state !== 'idle'
  return (
    <>
      <div>
        <h1 ref={focusOnMount} tabIndex={-1}>
          Was wurde gesagt?
        </h1>
        {scene.retellTranslated ? (
          <p>Erzähl laut auf Deutsch, was du verstanden hast. Wenn du magst, nimm dich dabei auf.</p>
        ) : (
          <p>
            Erzähl es laut auf {language.language}. Zwei oder drei einfache Sätze genügen, zum Beispiel mit <span lang={language.code}>„{language.retell}“</span>. Was dir noch fehlt, sagst du auf Deutsch.
          </p>
        )}
      </div>

      {!shown && <Recorder recorder={recorder} />}
      {shown && (
        <section>
          <h2>Was davon hattest du?</h2>
          {scene.points.map((point) => (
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
