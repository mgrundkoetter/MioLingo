import { useState } from 'react'
import type { Item } from '../../content'
import { playComparison } from '../../platform/audio'
import { AssessmentStatus, RatedPhrase, useAssessment } from '../Assessment'
import { Player, Recorder } from '../controls'
import { useRecorder } from '../hooks'

type Props = { item: Item; recall: boolean; onDone: (results: Record<string, boolean>) => void }

/** Neue Sätze werden nachgesprochen, bekannte aus dem Deutschen abgerufen. */
export function SpeakStep({ item, recall, onDone }: Props) {
  const [revealed, setRevealed] = useState(!recall)
  const { assessment, assess, reset } = useAssessment(item.it)
  const recorder = useRecorder((recording) => {
    setRevealed(true)
    void assess(recording)
    void playComparison(item.id, recording)
  })
  const { state, url } = recorder
  const recording = state !== 'idle'
  const toggle = () => {
    reset()
    return recorder.toggle()
  }

  return (
    <>
      <h1>{recall ? 'Sag es auf Italienisch' : 'Hör zu und sprich nach'}</h1>
      <div className="prompt">
        {revealed && <RatedPhrase text={item.it} assessment={assessment} />}
        <p className={revealed ? undefined : 'phrase'}>{item.de}</p>
        {revealed && !recording && <Player itemId={item.id} autoPlay={!url} />}
      </div>

      <AssessmentStatus assessment={assessment} />
      <Recorder recorder={{ ...recorder, toggle }}>
        {url && (
          <button className="btn" onClick={() => void playComparison(item.id, url)}>
            Vergleichen
          </button>
        )}
      </Recorder>

      {revealed ? (
        <div className="bottom split">
          <button className="btn" disabled={recording} onClick={() => onDone({ [item.id]: false })}>
            Noch mal üben
          </button>
          <button className="btn primary" disabled={recording} onClick={() => onDone({ [item.id]: true })}>
            Ging gut
          </button>
        </div>
      ) : (
        <button className="btn bottom" disabled={recording} onClick={() => setRevealed(true)}>
          Lösung zeigen
        </button>
      )}
    </>
  )
}
