import { useState } from 'react'
import { checkAnswer, type Verdict } from '../../core/answer'
import type { Step } from '../../core/session'
import { Player } from '../controls'

type Props = { step: Extract<Step, { type: 'tiles' }>; checked: boolean; onCheck: (verdict: Verdict) => void }

export function TilesStep({ step: { item, tiles, prompt }, checked, onCheck }: Props) {
  const [chosen, setChosen] = useState<number[]>([])
  const submit = () => onCheck(checkAnswer(chosen.map((i) => tiles[i]).join(' '), [item.it, ...item.alt]))

  return (
    <>
      <h1>{prompt === 'audio' ? 'Was hörst du?' : 'Übersetze den Satz'}</h1>
      <div className="card prompt">
        {prompt === 'audio' ? <Player itemId={item.id} autoPlay /> : <p className="phrase">{item.de}</p>}
      </div>

      <div className="answer" lang="it" role="group" aria-label="Deine Antwort">
        {chosen.map((i) => (
          <button key={i} className="chip" disabled={checked} onClick={() => setChosen(chosen.filter((c) => c !== i))}>
            {tiles[i]}
          </button>
        ))}
      </div>

      <div className="pool" lang="it" role="group" aria-label="Wörter zur Auswahl">
        {tiles.map((tile, i) => (
          <button key={i} className="chip" disabled={checked || chosen.includes(i)} onClick={() => setChosen([...chosen, i])}>
            {tile}
          </button>
        ))}
      </div>

      {!checked && (
        <button className="btn primary bottom" disabled={!chosen.length} onClick={submit}>
          Prüfen
        </button>
      )}
    </>
  )
}
