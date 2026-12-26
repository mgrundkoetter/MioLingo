import { useRef, useState } from 'react'
import type { Story } from '../../content'
import { seeded, shuffle } from '../../core/random'
import { playAudio, playSequence, stopAudio } from '../../platform/audio'
import { focusOnMount, SoundError } from '../controls'

/** Erst hören, dann Fragen beantworten, zuletzt alles nachlesen. */
export function StoryStep({ scene, onDone }: { scene: Story; onDone: () => void }) {
  const [line, setLine] = useState<number>()
  const [heard, setHeard] = useState(false)
  const [showText, setShowText] = useState(false)
  const [question, setQuestion] = useState<number>()
  const [choice, setChoice] = useState<string>()
  const [orders] = useState(() => scene.questions.map((q, i) => shuffle(q.options, seeded(Date.now() + i))))

  const [failed, setFailed] = useState(false)
  const attempt = useRef(0)

  const listen = async () => {
    const own = ++attempt.current
    setFailed(false)
    const result = await playSequence(
      scene.lines.map((l) => l.audioId),
      setLine,
    )
    if (own !== attempt.current) return
    setLine(undefined)
    setFailed(result === 'failed')
    if (result === 'done') setHeard(true)
  }

  if (question !== undefined && question < scene.questions.length) {
    const { q, options } = scene.questions[question]!
    const right = options[0]
    return (
      <>
        <h1 key={question} ref={focusOnMount} tabIndex={-1}>
          {q}
        </h1>
        <div className="column">
          {orders[question]!.map((option) => (
            <button
              key={option}
              className={`choice ${choice && option === right ? 'solution' : ''} ${choice === option && option !== right ? 'clash' : ''}`}
              disabled={!!choice}
              onClick={() => setChoice(option)}
            >
              {option}
            </button>
          ))}
        </div>
        <p aria-live="polite" className="why">
          {choice && (choice === right ? 'Richtig verstanden.' : `Nicht ganz. Richtig ist: ${right}`)}
        </p>
        <button
          key={choice}
          ref={choice ? focusOnMount : undefined}
          className="btn primary bottom"
          disabled={!choice}
          onClick={() => {
            setChoice(undefined)
            setQuestion(question + 1)
          }}
        >
          Weiter
        </button>
      </>
    )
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
          <button className="btn listen" onClick={() => void listen()}>
            <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
              <path d="M8 5v14l11-7z" />
            </svg>
            <span>Geschichte anhören</span>
          </button>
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
