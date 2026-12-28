import { useState } from 'react'
import { NARRATOR, type Story } from '../../content'
import { playAudio, stopAudio } from '../../platform/audio'
import { Figure } from '../Figure'
import { ListenButton, SoundError } from '../controls'
import { useSequence } from '../hooks'
import { QuestionList } from './Question'
import { Transcript } from './Transcript'
import { language } from '../../language'

/** Erst hören, dann Fragen beantworten, zuletzt alles nachlesen. */
export function StoryStep({ scene, onDone }: { scene: Story; onDone: () => void }) {
  const [stage, setStage] = useState<'listen' | 'questions' | 'text'>('listen')
  const { line, heard, failed, setFailed, listen } = useSequence(scene.lines)
  const [showText, setShowText] = useState(false)

  if (stage === 'questions') return <QuestionList questions={scene.questions} onDone={() => setStage('text')} />
  if (stage === 'text') return <Transcript lines={scene.lines} onDone={onDone} />

  return (
    <div className="sides">
      <div>
        <div className="told">
          <div>
            <h1 lang={language.code} className="display-small">
              {scene.title}
            </h1>
            <p>Hör dir die Geschichte an. Du musst nicht jedes Wort verstehen.</p>
          </div>
          <Figure who={NARRATOR} talking={line !== undefined && scene.lines[line]!.voice === NARRATOR} />
        </div>

        <div className="player large">
          <ListenButton label="Geschichte anhören" onClick={() => void listen()} />
          <button className="btn" onClick={() => setShowText(!showText)}>
            {showText ? 'Text verbergen' : 'Text zeigen'}
          </button>
        </div>

        {failed && <SoundError />}
      </div>
      <div>
        <ol className="rows story">
          {scene.lines.map((l, i) => (
            <li key={l.audioId} className={line === i ? 'current' : ''}>
              {showText ? (
                <button onClick={() => void playAudio(l.audioId).then((ok) => setFailed(!ok))}>
                  <span className="foreign" lang={language.code}>
                    {l.text}
                  </span>
                </button>
              ) : (
                <span className="veiled" style={{ inlineSize: `${Math.min(100, 20 + l.text.length * 1.6)}%` }} />
              )}
            </li>
          ))}
        </ol>

        <button
          className="btn primary bottom"
          disabled={!heard && !showText}
          onClick={() => {
            stopAudio()
            setStage('questions')
          }}
        >
          Zu den Fragen
        </button>
      </div>
    </div>
  )
}
