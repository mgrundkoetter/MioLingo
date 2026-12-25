import { useState } from 'react'
import type { Item } from '../../content'
import { checkAnswer, type Verdict } from '../../core/answer'
import { Player } from '../controls'

type Props = { item: Item; checked: boolean; onCheck: (verdict: Verdict) => void }

export function TypeStep({ item, checked, onCheck }: Props) {
  const [text, setText] = useState('')

  return (
    <form
      className="step"
      onSubmit={(e) => {
        e.preventDefault()
        if (text.trim() && !checked) onCheck(checkAnswer(text, [item.it]))
      }}
    >
      <h1>Schreib, was du hörst</h1>
      <div className="prompt">
        <Player itemId={item.id} autoPlay large />
      </div>
      <input
        type="text"
        lang="it"
        aria-label="Deine Antwort"
        placeholder="Auf Italienisch"
        autoCapitalize="off"
        autoComplete="off"
        autoCorrect="off"
        spellCheck={false}
        enterKeyHint="done"
        disabled={checked}
        value={text}
        onChange={(e) => setText(e.target.value)}
      />
      {!checked && (
        <button className="btn primary bottom" disabled={!text.trim()}>
          Prüfen
        </button>
      )}
    </form>
  )
}
