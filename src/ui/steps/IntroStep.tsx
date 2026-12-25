import type { Item } from '../../content'
import { playAudio } from '../../platform/audio'

export function IntroStep({ items, onDone }: { items: Item[]; onDone: () => void }) {
  return (
    <>
      <h1>Neue Wörter</h1>
      <p>Tippe ein Wort an, hör zu und sprich es nach.</p>
      <ul className="rows">
        {items.map((item) => (
          <li key={item.id}>
            <button onClick={() => void playAudio(item.id)}>
              <span className="phrase italian" lang="it">
                {item.it}
              </span>
              <span>{item.de}</span>
            </button>
          </li>
        ))}
      </ul>
      <button className="btn primary bottom" onClick={onDone}>
        Weiter
      </button>
    </>
  )
}
