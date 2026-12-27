import type { ReactNode } from 'react'
import type { Line, Question } from '../../content'
import { stopAudio } from '../../platform/audio'
import { focusOnMount, ListenButton, SoundError } from '../controls'
import { useSequence } from '../hooks'

export const QuestionPreview = ({ questions }: { questions: Question[] }) => (
  <ul className="cues">
    {questions.map(({ q }) => (
      <li key={q}>{q}</li>
    ))}
  </ul>
)

type Props = { title: string; text: string; lines: Line[]; next: string; onNext: () => void; children: ReactNode }

/** Ein Stück am Stück hören, ohne den Text zu sehen. Weiter geht es nach dem ersten vollständigen Hören. */
export function Listen({ title, text, lines, next, onNext, children }: Props) {
  const { line, heard, failed, listen } = useSequence(lines)
  return (
    <>
      <div>
        <h1 ref={focusOnMount} tabIndex={-1}>
          {title}
        </h1>
        <p>{text}</p>
      </div>
      {children}

      <div className="player large">
        <ListenButton label="Anhören" onClick={() => void listen()} />
      </div>
      <progress value={line === undefined ? (heard ? 1 : 0) : line / lines.length} max={1} aria-label="Fortschritt beim Hören" />
      {failed && <SoundError />}

      <button
        className="btn primary bottom"
        disabled={!heard && !failed}
        onClick={() => {
          stopAudio()
          onNext()
        }}
      >
        {next}
      </button>
    </>
  )
}
