import { useState, type ReactNode } from 'react'
import type { Question as Source } from '../../content'
import { seeded, shuffle } from '../../core/random'
import { focusOnMount } from '../controls'

type Props = { question: Source; praise?: string; next?: string; onNext: () => void; children?: ReactNode }

/** Frage mit drei Antworten, children stehen dazwischen. Braucht einen key je Frage. */
export function Question({ question: { q, options }, praise = 'Richtig verstanden.', next = 'Weiter', onNext, children }: Props) {
  const [order] = useState(() => shuffle(options, seeded(Date.now())))
  const [choice, setChoice] = useState<string>()
  const right = options[0]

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
            onClick={() => setChoice(option)}
          >
            {option}
          </button>
        ))}
      </div>
      <p aria-live="polite" className="why">
        {choice && (choice === right ? praise : `Nicht ganz. Richtig ist: ${right}`)}
      </p>
      <button key={choice} ref={choice ? focusOnMount : undefined} className="btn primary bottom" disabled={!choice} onClick={onNext}>
        {next}
      </button>
    </>
  )
}
