import { useState, type ReactNode } from 'react'
import type { Question as Source } from '../../content'
import { seeded, shuffle } from '../../core/random'
import { isAnswerConfirmed } from '../../platform/answers'
import { focusOnMount } from '../controls'
import { useTapGuard } from '../hooks'

type Props = { question: Source; praise?: string; next?: string; onAnswer?: (right: boolean) => void; onNext: () => void; children?: ReactNode }

/** Frage mit drei Antworten, children stehen dazwischen. Braucht einen key je Frage. */
export function Question({ question: { q, options }, praise = 'Richtig verstanden.', next = 'Weiter', onAnswer, onNext, children }: Props) {
  const [order] = useState(() => shuffle(options, seeded(Date.now())))
  const [choice, setChoice] = useState<string>()
  const [marked, setMarked] = useState<string>()
  const [confirm] = useState(isAnswerConfirmed)
  const guarded = useTapGuard(choice) && confirm
  const right = options[0]

  const answer = (option: string) => {
    setChoice(option)
    onAnswer?.(option === right)
  }

  return (
    <>
      <h1 ref={focusOnMount} tabIndex={-1}>
        {q}
      </h1>
      {children}
      <div className="column">
        {order.map((option) => (
          <button
            key={option}
            className={`choice ${choice && option === right ? 'solution' : ''} ${choice === option && option !== right ? 'clash' : ''}`}
            disabled={!!choice}
            aria-pressed={confirm && !choice ? marked === option : undefined}
            onClick={() => (confirm ? setMarked(option) : answer(option))}
          >
            {option}
          </button>
        ))}
      </div>
      <p aria-live="polite" className="why">
        {choice && (choice === right ? praise : `Nicht ganz. Richtig ist: ${right}`)}
      </p>
      {confirm && !choice ? (
        <button className="btn primary bottom" disabled={!marked} onClick={() => answer(marked!)}>
          Prüfen
        </button>
      ) : (
        <button key={choice} ref={choice ? focusOnMount : undefined} className="btn primary bottom" disabled={!choice} aria-disabled={guarded} onClick={() => guarded || onNext()}>
          {next}
        </button>
      )}
    </>
  )
}

type ListProps = { questions: Source[]; onAnswer?: (index: number, right: boolean) => void; onDone: () => void }

/** Mehrere Fragen nacheinander. */
export function QuestionList({ questions, onAnswer, onDone }: ListProps) {
  const [at, setAt] = useState(0)
  return (
    <Question
      key={at}
      question={questions[at]!}
      onAnswer={(right) => onAnswer?.(at, right)}
      onNext={() => (at === questions.length - 1 ? onDone() : setAt(at + 1))}
    />
  )
}
