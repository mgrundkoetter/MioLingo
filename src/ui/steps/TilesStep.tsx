import { useState } from 'react'
import { checkAnswer, type Verdict } from '../../core/answer'
import type { Step } from '../../core/session'
import { Player } from '../controls'
import { WordTiles } from './WordTiles'

type Props = { step: Extract<Step, { type: 'tiles' }>; checked: boolean; action?: string; onCheck: (verdict: Verdict) => void }

export function TilesStep({ step: { item, tiles, prompt }, checked, action = 'Prüfen', onCheck }: Props) {
  const [chosen, setChosen] = useState<number[]>([])
  const submit = () => onCheck(checkAnswer(chosen.map((i) => tiles[i]).join(' '), [item.text, ...item.alt]))

  return (
    <div className="sides">
      <div>
        <h1>{prompt === 'audio' ? 'Was hörst du?' : 'Übersetze den Satz'}</h1>
        <div className="prompt">
          {prompt === 'audio' ? <Player itemId={item.id} autoPlay large /> : <p className="phrase">{item.de}</p>}
        </div>
      </div>
      <div>
        <WordTiles tiles={tiles} solution={item.text} chosen={chosen} disabled={checked} onChange={setChosen} />

        {!checked && (
          <button className="btn primary bottom" disabled={!chosen.length} onClick={submit}>
            {action}
          </button>
        )}
      </div>
    </div>
  )
}
