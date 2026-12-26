import { useState } from 'react'
import type { Tell } from '../../content'
import { playAudio, playRecording, playSequence, stopAudio } from '../../platform/audio'
import { Recorder } from '../controls'
import { useRecorder } from '../hooks'

/** Frei erzählen, sich anhören und danach eine Beispielantwort vergleichen. */
export function TellStep({ scene, onDone }: { scene: Tell; onDone: () => void }) {
  const [help, setHelp] = useState(false)
  const [example, setExample] = useState(false)
  const recorder = useRecorder((url) => void playRecording(url))
  const recording = recorder.state === 'recording'
  const playExample = () => void playSequence(scene.lines.map((l) => l.audioId))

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
                <button onClick={() => void playAudio(l.audioId)}>
                  <span className="italian" lang="it">
                    {l.it}
                  </span>
                  <span className="small">{l.de}</span>
                </button>
              </li>
            ))}
          </ol>
        </section>
      )}

      {example ? (
        <div className="bottom split">
          <button className="btn" disabled={recording} onClick={playExample}>
            Noch mal hören
          </button>
          <button
            className="btn primary"
            disabled={recording}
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
            playExample()
          }}
        >
          Beispiel anhören
        </button>
      )}
    </>
  )
}
