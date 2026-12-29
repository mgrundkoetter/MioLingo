import { useState } from 'react'
import type { Verdict } from '../../core/answer'
import type { Step } from '../../core/session'
import { language } from '../../language'

type Props = { step: Extract<Step, { type: 'gap' }>; checked: boolean; action?: string; onCheck: (verdict: Verdict) => void }

const LETTER = /[\p{L}']/u

/** Teilt den Satz am Lückenwort, ohne Treffer mitten in anderen Wörtern. */
function splitAt(sentence: string, word: string): [string, string] {
  let at = sentence.indexOf(word)
  while (at >= 0) {
    const end = at + word.length
    if (!LETTER.test(sentence[at - 1] ?? ' ') && !LETTER.test(sentence[end] ?? ' ')) {
      return [sentence.slice(0, at), sentence.slice(end)]
    }
    at = sentence.indexOf(word, at + 1)
  }
  return [sentence, '']
}

export function GapStep({ step: { item, options }, checked, action = 'Prüfen', onCheck }: Props) {
  const [choice, setChoice] = useState<string>()
  const answer = item.gap![0]!
  const [before, after] = splitAt(item.text, answer)

  return (
    <div className="sides">
      <div>
        <h1>Was fehlt?</h1>
        <div className="prompt">
          <p className="phrase foreign" lang={language.code}>
            {before}
            <span className="gap">{choice ?? <span className="visually-hidden">Lücke</span>}</span>
            {after}
          </p>
          <p>{item.de}</p>
        </div>
      </div>
      <div>
        <div className="column" lang={language.code}>
          {options.map((option) => (
            <button key={option} className="choice" aria-pressed={choice === option} disabled={checked} onClick={() => setChoice(option)}>
              {option}
            </button>
          ))}
        </div>

        {!checked && (
          <button className="btn primary bottom" disabled={!choice} onClick={() => onCheck(choice === answer ? 'correct' : 'wrong')}>
            {action}
          </button>
        )}
      </div>
    </div>
  )
}
