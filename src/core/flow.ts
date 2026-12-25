type Layout = { width: number; gap: number; rowHeight: number }

/** Mittelpunkt des letzten Worts der Liste, wenn alle umbrechend gesetzt werden. */
function lastCenter(widths: number[], { width, gap, rowHeight }: Layout) {
  let x = 0
  let row = 0
  let center = 0
  for (const w of widths) {
    if (x > 0 && x + w > width) {
      x = 0
      row++
    }
    center = x + w / 2
    x += w + gap
  }
  return { x: center, y: row * (rowHeight + gap) + rowHeight / 2 }
}

/** Die Einfügestelle, an der das gezogene Wort dem Punkt am nächsten läge. */
export function nearestIndex(others: number[], dragged: number, point: { x: number; y: number }, layout: Layout): number {
  const distances = Array.from({ length: others.length + 1 }, (_, i) => {
    const center = lastCenter([...others.slice(0, i), dragged], layout)
    return Math.hypot(center.x - point.x, center.y - point.y)
  })
  return distances.indexOf(Math.min(...distances))
}
