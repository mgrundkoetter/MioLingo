import { useState } from 'react'
import type { Tell } from '../../content'
import { playAudio, playRecording, playSequence, stopAudio } from '../../platform/audio'
import { Recorder, SoundError } from '../controls'
import { useRecorder, useTapGuard } from '../hooks'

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
    <>
      <div>
        <h1>{scene.title}</h1>
        <p>{scene.task} Zwei oder drei Sätze genügen, Fehler sind erlaubt.</p>
      </div>

      <ul className="cues">
        {scene.cues.map((cue) => (
          <li key={cue.de}>
            {cue.de}
            {help && (
              <span className="italian" lang="it">
                {cue.it}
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

      <Recorder recorder={recorder} />

      {example && (
        <section>
          <h2>So könnte es klingen</h2>
          <ol className="rows story">
            {scene.lines.map((l) => (
              <li key={l.audioId}>
                <button disabled={recording} onClick={() => void playAudio(l.audioId).then((ok) => setFailed(!ok))}>
                  <span className="italian" lang="it">
                    {l.it}
                  </span>
                  <span className="small">{l.de}</span>
                </button>
              </li>
            ))}
          </ol>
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
    </>
  )
}
