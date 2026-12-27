import { useState } from 'react'
import type { Turn, Voice } from '../content'
import { Figure } from './Figure'
import { useClip } from './hooks'
import { language } from '../language'

type Props = { turn: Turn; partner: Voice; onPlay: () => void }

export function Bubble({ turn, partner, onPlay }: Props) {
  const [translated, setTranslated] = useState(false)
  const talking = useClip(turn.audioId)
  const mine = turn.options !== undefined
  return (
    <li className={mine ? '' : 'said'}>
      {!mine && <Figure who={partner} talking={talking} />}
      <div className={`bubble ${mine ? 'mine' : ''}`}>
        <button className="foreign" lang={language.code} onClick={onPlay}>
          {turn.text}
        </button>
        {translated ? (
          <p>{turn.de}</p>
        ) : (
          <button className="link small" onClick={() => setTranslated(true)}>
            Übersetzung
          </button>
        )}
      </div>
    </li>
  )
}
