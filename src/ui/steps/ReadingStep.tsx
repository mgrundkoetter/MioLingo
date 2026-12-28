import { useState } from 'react'
import type { Reading } from '../../content'
import { stopAudio } from '../../platform/audio'
import { focusOnMount, ReadableLines } from '../controls'
import { QuestionList } from './Question'
import { Transcript } from './Transcript'
import { language } from '../../language'

/** Lesen, Fragen beantworten, mit Übersetzung vergleichen. Die neuen Wörter kamen schon davor. */
export function ReadingStep({ scene, onDone }: { scene: Reading; onDone: () => void }) {
  const [stage, setStage] = useState<'read' | 'questions' | 'text'>('read')

  if (stage === 'questions') return <QuestionList questions={scene.questions} onDone={() => setStage('text')} />
  if (stage === 'text') return <Transcript lines={scene.lines} onDone={onDone} />

  return (
    <div className="sides">
      <div>
        <div>
          <h1 ref={focusOnMount} tabIndex={-1} lang={language.code} className="display-small">
            {scene.title}
          </h1>
          <p>Lies den Text laut. Tippe einen Satz an, um ihn zu hören.</p>
        </div>
      </div>
      <div>
        <ReadableLines lines={scene.lines} translated={false} />
        <button
          className="btn primary bottom"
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
