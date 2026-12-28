/**
 * Einstufung: sucht die erste Einheit, die noch nicht sitzt, und halbiert dafür mit jeder Runde den Bereich.
 * Einheiten unter `low` sitzen, die ab `high` nicht. Steht beides gleich, ist die Suche zu Ende.
 */
export type Placement = {
  count: number

  /** Erste Einheit, die noch nicht geschafft ist */
  start: number
  low: number
  high: number

  /** Antworten der laufenden Runde */
  round: boolean[]

  /** In der schwersten bestandenen Einheit war ein Fehler. */
  shaky: boolean
  results: Record<string, boolean>
}

export const ROUND = 3

export const startPlacement = (count: number, start = 0): Placement => ({ count, start, low: start, high: count, round: [], shaky: false, results: {} })

export const isPlaced = (p: Placement) => p.low >= p.high

/** Einheit, die gerade geprüft wird */
export const testedUnit = (p: Placement) => Math.floor((p.low + p.high) / 2)

/** Eine Runde endet mit der dritten Antwort oder mit dem zweiten Fehler. */
export function place(p: Placement, itemId: string, correct: boolean): Placement {
  const round = [...p.round, correct]
  const results = { ...p.results, [itemId]: correct }
  const wrong = round.filter((r) => !r).length
  if (wrong < 2 && round.length < ROUND) return { ...p, round, results }
  const unit = testedUnit(p)
  return wrong < 2 ? { ...p, results, round: [], low: unit + 1, shaky: wrong > 0 } : { ...p, results, round: [], high: unit }
}

/** Im Zweifel eine Einheit niedriger. */
export const entryUnit = (p: Placement) => Math.min(p.count - 1, Math.max(p.start, p.low - (p.shaky ? 1 : 0)))

/** Anteil der längsten möglichen Suche */
export function placementShare({ count, start, low, high, round }: Placement) {
  const rounds = (units: number) => Math.ceil(Math.log2(units + 1))
  const total = rounds(count - start)
  return total ? (total - rounds(high - low) + round.length / ROUND) / total : 1
}
