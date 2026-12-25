import { useState } from 'react'
import type { Item } from '../../content'
import { Player } from '../controls'

type Props = { item: Item; recall: boolean; onDone: (results: Record<string, boolean>) => void }

/** Neue Sätze werden nachgesprochen, bekannte aus dem Deutschen abgerufen. */
export function SpeakStep({ item, recall, onDone }: Props) {
  const [revealed, setRevealed] = useState(!recall)

  return (
    <>
      <h1>{recall ? 'Sag es auf Italienisch' : 'Hör zu und sprich nach'}</h1>
      <div className="card prompt">
        {revealed && (
          <p className="phrase" lang="it">
            {item.it}
          </p>
        )}
        <p className={revealed ? undefined : 'phrase'}>{item.de}</p>
        {revealed && <Player itemId={item.id} autoPlay />}
      </div>

      {revealed ? (
        <div className="bottom split">
          <button className="btn" onClick={() => onDone({ [item.id]: false })}>
            Noch mal üben
          </button>
          <button className="btn primary" onClick={() => onDone({ [item.id]: true })}>
            Ging gut
          </button>
        </div>
      ) : (
        <button className="btn primary bottom" onClick={() => setRevealed(true)}>
          Lösung zeigen
        </button>
      )}
    </>
  )
}
