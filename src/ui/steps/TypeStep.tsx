import { useState } from 'react'
import type { Item } from '../../content'
import { checkAnswer, needsArticle, type Verdict } from '../../core/answer'
import { Player } from '../controls'

type Props = { item: Item; prompt: 'text' | 'audio'; checked: boolean; onCheck: (verdict: Verdict) => void }

export function TypeStep({ item, prompt, checked, onCheck }: Props) {
  const [text, setText] = useState('')

  return (
    <form
      className="step"
      onSubmit={(e) => {
        e.preventDefault()
        if (text.trim() && !checked) onCheck(checkAnswer(text, prompt === 'text' ? [item.it, ...item.alt] : [item.it]))
      }}
    >
      <h1>{prompt === 'audio' ? 'Schreib, was du hörst' : 'Schreib es auf Italienisch'}</h1>
      <div className="prompt">
        {prompt === 'audio' ? <Player itemId={item.id} autoPlay large /> : <p className="phrase">{item.de}</p>}
      </div>
      <input
        type="text"
        lang="it"
        aria-label="Deine Antwort"
        placeholder={prompt === 'text' && needsArticle(item) ? 'Mit Artikel' : 'Auf Italienisch'}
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
