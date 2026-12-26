import { useState } from 'react'
import type { Turn } from '../content'

export function Bubble({ turn, onPlay }: { turn: Turn; onPlay: () => void }) {
  const [translated, setTranslated] = useState(false)
  return (
    <li className={`bubble ${turn.options ? 'mine' : ''}`}>
      <button className="italian" lang="it" onClick={onPlay}>
        {turn.it}
      </button>
      {translated ? (
        <p>{turn.de}</p>
      ) : (
        <button className="link small" onClick={() => setTranslated(true)}>
          Übersetzung
        </button>
      )}
    </li>
  )
}
