import { useLayoutEffect, useRef, useState, type PointerEvent } from 'react'
import { tokens } from '../../core/tokens'
import { nearestIndex } from '../../core/flow'
import { language } from '../../language'

type Props = { tiles: string[]; solution: string; chosen: number[]; disabled: boolean; onChange: (chosen: number[]) => void }

/** `order` ist die Antwort, die beim Loslassen entstünde. */
type Drag = { tile: number; order: number[]; x: number; y: number; grabX: number; grabY: number }

/** Ab dieser Strecke gilt eine Berührung als Ziehen statt als Antippen. */
const THRESHOLD = 6

const without = (order: number[], tile: number) => order.filter((t) => t !== tile)

function moveTo(order: number[], tile: number, index: number) {
  const rest = without(order, tile)
  return [...rest.slice(0, index), tile, ...rest.slice(index)]
}

/** Hält unsichtbar den Platz für diese Wörter frei. */
const Spacer = ({ words }: { words: string[] }) => (
  <div className="words spacer" aria-hidden="true">
    {words.map((word, i) => (
      <span key={i} className="chip">
        {word}
      </span>
    ))}
  </div>
)

/** Antwort und Auswahl: Ziehen geht in beide Richtungen, Antippen setzt oder entfernt, Pfeiltasten verschieben. */
export function WordTiles({ tiles, solution, chosen, disabled, onChange }: Props) {
  const answer = useRef<HTMLDivElement>(null)
  const pool = useRef<HTMLDivElement>(null)
  const start = useRef<{ x: number; y: number }>(undefined)
  const dragged = useRef(false)
  const latest = useRef<Drag>(undefined)
  const held = useRef<HTMLElement>(undefined)
  const [drag, setDrag] = useState<Drag>()

  // Das gezogene Wort folgt dem Finger, egal wohin die neue Reihenfolge es setzt.
  useLayoutEffect(() => {
    const element = held.current
    if (!drag || !element) return
    element.style.translate = 'none'
    const rect = element.getBoundingClientRect()
    element.style.translate = `${drag.x - drag.grabX - rect.left}px ${drag.y - drag.grabY - rect.top}px`
    return () => {
      element.style.translate = ''
    }
  }, [drag])

  /** Die neue Antwort, wenn die linke obere Ecke des gezogenen Worts hier läge. */
  const orderAt = (tile: number, element: HTMLElement, left: number, top: number) => {
    const { offsetWidth: width, offsetHeight: rowHeight } = element
    const others = without(chosen, tile)
    if (top + rowHeight / 2 > pool.current!.getBoundingClientRect().top) return others

    const box = answer.current!
    const area = box.getBoundingClientRect()
    const widths = others.map((t) => box.querySelector<HTMLElement>(`[data-tile="${t}"]`)!.offsetWidth)
    const center = { x: left - area.left + width / 2, y: top - area.top + rowHeight / 2 }
    const gap = parseFloat(getComputedStyle(box).columnGap)
    return moveTo(chosen, tile, nearestIndex(widths, width, center, { width: area.width, gap, rowHeight }))
  }

  const onPointerDown = (e: PointerEvent<HTMLElement>) => {
    if (latest.current) return
    start.current = { x: e.clientX, y: e.clientY }
    dragged.current = false
    held.current = e.currentTarget
    e.currentTarget.setPointerCapture(e.pointerId)
  }

  const onPointerMove = (tile: number) => (e: PointerEvent<HTMLElement>) => {
    if (!start.current || held.current !== e.currentTarget) return
    const { clientX: x, clientY: y } = e
    if (!latest.current && Math.hypot(x - start.current.x, y - start.current.y) < THRESHOLD) return
    dragged.current = true
    const rect = e.currentTarget.getBoundingClientRect()
    const { grabX, grabY } = latest.current ?? { grabX: start.current.x - rect.left, grabY: start.current.y - rect.top }
    latest.current = { tile, x, y, grabX, grabY, order: orderAt(tile, e.currentTarget, x - grabX, y - grabY) }
    setDrag(latest.current)
  }

  const finish = (e: PointerEvent<HTMLElement>, order?: number[]) => {
    if (held.current !== e.currentTarget) return
    if (order) onChange(order)
    start.current = undefined
    latest.current = undefined
    setDrag(undefined)
  }

  const handlers = (tile: number, onTap: () => void) => ({
    onPointerDown,
    onPointerMove: onPointerMove(tile),
    onPointerUp: (e: PointerEvent<HTMLElement>) => finish(e, latest.current?.order),
    onPointerCancel: (e: PointerEvent<HTMLElement>) => finish(e),
    onClick: (e: { detail: number }) => {
      // Nach dem Ziehen folgt noch ein Klick, von der Tastatur kommt er mit detail 0.
      if (!dragged.current || e.detail === 0) onTap()
      dragged.current = false
    },
  })

  const chipClass = (tile: number) => `chip ${drag?.tile === tile ? 'dragging' : ''}`

  // Während des Ziehens ordnet nur CSS um, damit das gezogene Element im DOM bleibt.
  const position = (tile: number) => {
    const index = drag?.order.indexOf(tile)
    return index === -1 ? tiles.length : index
  }

  return (
    <>
      <div className="answer">
        <Spacer words={tiles} />
        <Spacer words={tokens(solution)} />
        <div className="words" lang={language.code} role="group" aria-label="Deine Antwort" ref={answer}>
          {chosen.map((tile, i) => (
            <button
              key={tile}
              data-tile={tile}
              className={chipClass(tile)}
              style={{ order: position(tile) }}
              disabled={disabled}
              {...handlers(tile, () => onChange(without(chosen, tile)))}
              onKeyDown={(e) => {
                const step = { ArrowLeft: -1, ArrowRight: 1 }[e.key]
                if (step) onChange(moveTo(chosen, tile, Math.max(0, i + step)))
              }}
            >
              {tiles[tile]}
            </button>
          ))}
          {drag && !chosen.includes(drag.tile) && drag.order.includes(drag.tile) && (
            <span className="chip landing" style={{ order: position(drag.tile) }} aria-hidden="true">
              {tiles[drag.tile]}
            </span>
          )}
        </div>
      </div>

      <div className="pool words" lang={language.code} role="group" aria-label="Wörter zur Auswahl" ref={pool}>
        {tiles.map((tile, i) => (
          <button
            key={i}
            className={chipClass(i)}
            disabled={disabled || chosen.includes(i)}
            {...handlers(i, () => onChange([...chosen, i]))}
          >
            {tile}
          </button>
        ))}
      </div>
    </>
  )
}
