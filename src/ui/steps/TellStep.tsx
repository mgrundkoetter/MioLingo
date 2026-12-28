import { useState } from 'react'
import type { Tell } from '../../content'
import { playRecording, playSequence, stopAudio } from '../../platform/audio'
import { Lines, Recorder, SoundError } from '../controls'
import { useRecorder, useTapGuard } from '../hooks'
import { language } from '../../language'

/** Frei erzählen, sich anhören und danach eine Beispielantwort vergleichen. */
export function TellStep({ scene, onDone }: { scene: Tell; onDone: () => void }) {
  const [help, setHelp] = useState(false)
  const [example, setExample] = useState(false)
  const recorder = useRecorder((url) => void playRecording(url))
  const recording = recorder.state !== 'idle'
  const [failed, setFailed] = useState(false)
  const guarded = useTapGuard(example)
  const playExample = async () => setFailed((await playSequence(scene.lines.map((l) => l.audioId))) === 'failed')

  return (
    <div className="sides">
      <div>
        <div>
          <h1>{scene.title}</h1>
          <p>{scene.task} Zwei oder drei Sätze genügen, Fehler sind erlaubt.</p>
        </div>

        <ul className="cues">
          {scene.cues.map((cue) => (
            <li key={cue.de}>
              {cue.de}
              {help && (
                <span className="foreign" lang={language.code}>
                  {cue.text}
                </span>
              )}
            </li>
          ))}
        </ul>
        {!help && (
          <button className="link" onClick={() => setHelp(true)}>
            Satzanfänge zeigen
          </button>
        )}
      </div>
      <div>
        <Recorder recorder={recorder} />

        {example && (
          <section>
            <h2>So könnte es klingen</h2>
            <Lines lines={scene.lines} disabled={recording} />
            {failed && <SoundError />}
          </section>
        )}

        {example ? (
          <div className="bottom split">
            <button className="btn" disabled={recording} onClick={() => void playExample()}>
              Noch mal hören
            </button>
            <button
              className="btn primary"
              disabled={recording || guarded}
              onClick={() => {
                stopAudio()
                onDone()
              }}
            >
              Fertig
            </button>
          </div>
        ) : (
          <button
            className="btn primary bottom"
            disabled={recording}
            onClick={() => {
              setExample(true)
              void playExample()
            }}
          >
            Beispiel anhören
          </button>
        )}
      </div>
    </div>
  )
}
