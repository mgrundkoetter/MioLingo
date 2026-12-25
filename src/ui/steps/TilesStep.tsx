import { useState } from 'react'
import { checkAnswer, type Verdict } from '../../core/answer'
import type { Step } from '../../core/session'
import { Player } from '../controls'
import { AnswerTiles } from './AnswerTiles'

type Props = { step: Extract<Step, { type: 'tiles' }>; checked: boolean; onCheck: (verdict: Verdict) => void }

export function TilesStep({ step: { item, tiles, prompt }, checked, onCheck }: Props) {
  const [chosen, setChosen] = useState<number[]>([])
  const submit = () => onCheck(checkAnswer(chosen.map((i) => tiles[i]).join(' '), [item.it, ...item.alt]))

  return (
    <>
      <h1>{prompt === 'audio' ? 'Was hörst du?' : 'Übersetze den Satz'}</h1>
      <div className="prompt">
        {prompt === 'audio' ? <Player itemId={item.id} autoPlay large /> : <p className="phrase">{item.de}</p>}
      </div>

      <AnswerTiles tiles={tiles} chosen={chosen} disabled={checked} onChange={setChosen} />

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
