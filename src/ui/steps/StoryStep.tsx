import { useState } from 'react'
import type { Story } from '../../content'
import { playAudio, stopAudio } from '../../platform/audio'
import { ListenButton, SoundError } from '../controls'
import { useSequence } from '../hooks'
import { Question } from './Question'

/** Erst hören, dann Fragen beantworten, zuletzt alles nachlesen. */
export function StoryStep({ scene, onDone }: { scene: Story; onDone: () => void }) {
  const { line, heard, failed, setFailed, listen } = useSequence(scene.lines)
  const [showText, setShowText] = useState(false)
  const [question, setQuestion] = useState<number>()

  if (question !== undefined && question < scene.questions.length) {
    return <Question key={question} question={scene.questions[question]!} onNext={() => setQuestion(question + 1)} />
  }

  const reading = question !== undefined
  return (
    <>
      <div>
        <h1 lang="it" className="display-small">
          {scene.title}
        </h1>
        <p>{reading ? 'Hier ist der ganze Text. Tippe einen Satz an, um ihn zu hören.' : 'Hör dir die Geschichte an. Du musst nicht jedes Wort verstehen.'}</p>
      </div>

      {!reading && (
        <div className="player large">
          <ListenButton label="Geschichte anhören" onClick={() => void listen()} />
          <button className="btn" onClick={() => setShowText(!showText)}>
            {showText ? 'Text verbergen' : 'Text zeigen'}
          </button>
        </div>
      )}

      {failed && <SoundError />}

      <ol className="rows story">
        {scene.lines.map((l, i) => (
          <li key={l.audioId} className={line === i ? 'current' : ''}>
            {reading || showText ? (
              <button onClick={() => void playAudio(l.audioId).then((ok) => setFailed(!ok))}>
                <span className="italian" lang="it">
                  {l.it}
                </span>
                {reading && <span className="small">{l.de}</span>}
              </button>
            ) : (
              <span className="veiled" style={{ inlineSize: `${Math.min(100, 20 + l.it.length * 1.6)}%` }} />
            )}
          </li>
        ))}
      </ol>

      <button
        className="btn primary bottom"
        disabled={!reading && !heard && !showText}
        onClick={() => {
          stopAudio()
          if (reading) onDone()
          else setQuestion(0)
        }}
      >
        {reading ? 'Fertig' : 'Zu den Fragen'}
      </button>
    </>
  )
}
