import { useState } from 'react'
import type { Item } from '../../content'
import { seeded, shuffle } from '../../core/random'
import { playAudio } from '../../platform/audio'
import { language } from '../../language'

type Props = { items: Item[]; graded: string[]; onDone: (results: Record<string, boolean>) => void }
type Side = 'text' | 'de'
type Choice = { side: Side; id: string }

export function PairsStep({ items, graded, onDone }: Props) {
  const [columns] = useState(() => {
    const rng = seeded(Date.now())
    return { text: shuffle(items, rng), de: shuffle(items, rng) }
  })
  const [selected, setSelected] = useState<Choice>()
  const [matched, setMatched] = useState<string[]>([])
  const [missed, setMissed] = useState<string[]>([])
  const [clash, setClash] = useState<Choice[]>([])
  const complete = matched.length === items.length

  const pick = (choice: Choice) => {
    if (choice.side === 'text') void playAudio(choice.id)
    setClash([])
    if (!selected || selected.side === choice.side) return setSelected(choice)
    setSelected(undefined)
    if (selected.id === choice.id) return setMatched([...matched, choice.id])
    setMissed([...missed, selected.id])
    setClash([selected, choice])
  }

  const column = (side: Side) => (
    <div className="column" lang={side === 'de' ? 'de' : language.code}>
      {columns[side].map(({ id, [side]: label }) => {
        const is = (choice?: Choice) => choice?.side === side && choice.id === id
        return (
          <button
            key={id}
            className={`choice ${clash.some(is) ? 'clash' : ''}`}
            aria-pressed={is(selected)}
            disabled={matched.includes(id)}
            onClick={() => pick({ side, id })}
          >
            {label}
          </button>
        )
      })}
    </div>
  )

  return (
    <>
      <h1>Finde die Paare</h1>
      <div className="pairs">
        {column('text')}
        {column('de')}
      </div>
      <p aria-live="polite">{clash.length > 0 && 'Das passt nicht zusammen.'}</p>
      <button
        className="btn primary bottom"
        disabled={!complete}
        onClick={() => onDone(Object.fromEntries(graded.map((id) => [id, !missed.includes(id)])))}
      >
        Weiter
      </button>
    </>
  )
}
