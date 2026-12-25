import { useLayoutEffect, useRef, useState, type PointerEvent } from 'react'

type Props = { tiles: string[]; chosen: number[]; disabled: boolean; onChange: (chosen: number[]) => void }
type Drag = { tile: number; order: number[]; x: number; y: number; grabX: number; grabY: number }

/** Ab dieser Strecke gilt eine Berührung als Ziehen statt als Antippen. */
const THRESHOLD = 6

function moveTo(order: number[], tile: number, index: number) {
  const rest = order.filter((t) => t !== tile)
  return [...rest.slice(0, index), tile, ...rest.slice(index)]
}

/** Platzierte Wörter: Ziehen oder Pfeiltasten verschieben, Antippen entfernt. */
export function AnswerTiles({ tiles, chosen, disabled, onChange }: Props) {
  const box = useRef<HTMLDivElement>(null)
  const start = useRef<{ x: number; y: number }>(undefined)
  const dragged = useRef(false)
  const [drag, setDrag] = useState<Drag>()

  const chip = (tile: number) => box.current!.querySelector<HTMLElement>(`[data-tile="${tile}"]`)!

  // Das gezogene Wort folgt dem Finger, egal wohin die neue Reihenfolge es setzt.
  useLayoutEffect(() => {
    if (!drag) return
    const element = chip(drag.tile)
    element.style.translate = 'none'
    const rect = element.getBoundingClientRect()
    element.style.translate = `${drag.x - drag.grabX - rect.left}px ${drag.y - drag.grabY - rect.top}px`
    return () => {
      element.style.translate = ''
    }
  }, [drag])

  /** Zählt die Wörter, die in Leserichtung vor dem Finger liegen. */
  const indexAt = (tile: number, x: number, y: number) =>
    chosen.filter((other) => {
      if (other === tile) return false
      const rect = chip(other).getBoundingClientRect()
      return y > rect.bottom || (y >= rect.top && x > rect.left + rect.width / 2)
    }).length

  const onPointerDown = (e: PointerEvent<HTMLElement>) => {
    start.current = { x: e.clientX, y: e.clientY }
    dragged.current = false
    e.currentTarget.setPointerCapture(e.pointerId)
  }

  const onPointerMove = (tile: number) => (e: PointerEvent<HTMLElement>) => {
    if (!start.current) return
    const { clientX: x, clientY: y } = e
    if (!drag && Math.hypot(x - start.current.x, y - start.current.y) < THRESHOLD) return
    dragged.current = true
    const rect = e.currentTarget.getBoundingClientRect()
    const grab = drag ?? { grabX: start.current.x - rect.left, grabY: start.current.y - rect.top }
    setDrag({ tile, x, y, grabX: grab.grabX, grabY: grab.grabY, order: moveTo(chosen, tile, indexAt(tile, x, y)) })
  }

  const onPointerEnd = () => {
    start.current = undefined
    if (drag) onChange(drag.order)
    setDrag(undefined)
  }

  // Während des Ziehens ordnet nur CSS um, damit das gezogene Element im DOM bleibt.
  return (
    <div className="answer" lang="it" role="group" aria-label="Deine Antwort" ref={box}>
      {chosen.map((tile, i) => (
        <button
          key={tile}
          data-tile={tile}
          className={`chip ${drag?.tile === tile ? 'dragging' : ''}`}
          style={{ order: drag?.order.indexOf(tile) }}
          disabled={disabled}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove(tile)}
          onPointerUp={onPointerEnd}
          onPointerCancel={onPointerEnd}
          onClick={() => {
            if (!dragged.current) onChange(chosen.filter((t) => t !== tile))
            dragged.current = false
          }}
          onKeyDown={(e) => {
            const step = { ArrowLeft: -1, ArrowRight: 1 }[e.key]
            if (step) onChange(moveTo(chosen, tile, Math.max(0, i + step)))
          }}
        >
          {tiles[tile]}
        </button>
      ))}
    </div>
  )
}
