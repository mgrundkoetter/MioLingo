import { unitWords, type Item, type Unit } from '../content'
import type { Progress } from './progress'
import { shuffle, type Rng } from './random'

export const SPRINT_SECONDS = 90

/** Abzug für einen Fehlgriff, damit sich Raten nicht lohnt. */
export const PENALTY_SECONDS = 2

/** So viele bekannte Wörter braucht es, damit sich die Paare nicht ständig wiederholen. */
export const MIN_WORDS = 10

export type Tier = { id: 'bronze' | 'silver' | 'gold' | 'platinum'; name: string; pairs: number }

/** Stufen nach Paaren in einer Runde, aufsteigend. Sie ergeben sich aus dem Rekord und werden nicht gespeichert. */
export const TIERS: Tier[] = [
  { id: 'bronze', name: 'Bronze', pairs: 30 },
  { id: 'silver', name: 'Silber', pairs: 50 },
  { id: 'gold', name: 'Gold', pairs: 70 },
  { id: 'platinum', name: 'Platin', pairs: 90 },
]

export const tierOf = (pairs: number) => TIERS.findLast((t) => pairs >= t.pairs)

export const nextTier = (pairs: number) => TIERS.find((t) => pairs < t.pairs)

const ROWS = 5

/** Mit nur einem neuen Paar wäre klar, was zusammengehört. */
const REFILL_FROM = 2

export type Slot = { item: Item; done: boolean }
export type Board = { text: Slot[]; de: Slot[]; deck: Item[]; solved: number }

export const sprintWords = (units: Unit[], progress: Progress): Item[] =>
  units.flatMap((unit) => {
    const begun = new Set([...unit.lessons, unit.reading].filter((part) => progress.lessons[part.id]).flatMap((part) => part.words))
    return unitWords(unit).filter((w) => begun.has(w) || progress.cards[w.id])
  })

/** Unsichere Wörter kommen eher früh an die Reihe. */
export function sprintDeck(words: Item[], progress: Progress, rng: Rng): Item[] {
  const rank = new Map(words.map((w) => [w.id, rng() * (1 + (progress.cards[w.id]?.level ?? 1))]))
  return words.toSorted((a, b) => rank.get(a.id)! - rank.get(b.id)!)
}

/** Zieht Wörter, die sich in keiner Sprache mit den sichtbaren verwechseln lassen. */
function draw(deck: Item[], words: Item[], visible: Item[], count: number, rng: Rng) {
  const drawn: Item[] = []
  const fits = (item: Item) => [...visible, ...drawn].every((v) => v.text !== item.text && v.de !== item.de)
  let rest = deck
  while (drawn.length < count) {
    let index = rest.findIndex(fits)
    if (index < 0) {
      rest = [...rest, ...shuffle(words, rng)]
      index = rest.findIndex(fits)
    }
    drawn.push(rest[index]!)
    rest = rest.filter((_, i) => i !== index)
  }
  return { drawn, rest }
}

const slot = (item: Item): Slot => ({ item, done: false })

export function startBoard(words: Item[], deck: Item[], rng: Rng): Board {
  const { drawn, rest } = draw(deck, words, [], ROWS, rng)
  return { text: drawn.map(slot), de: shuffle(drawn, rng).map(slot), deck: rest, solved: 0 }
}

export function solve(board: Board, id: string): Board {
  const mark = (slots: Slot[]) => slots.map((s) => (s.item.id === id ? { ...s, done: true } : s))
  return { ...board, text: mark(board.text), de: mark(board.de), solved: board.solved + 1 }
}

export const needsRefill = (board: Board) => board.text.filter((s) => s.done).length >= REFILL_FROM

/** Ersetzt alle gelösten Paare, rechts in neuer Reihenfolge. */
export function refill(board: Board, words: Item[], rng: Rng): Board {
  const count = board.text.filter((s) => s.done).length
  const { drawn, rest } = draw(board.deck, words, board.text.map((s) => s.item), count, rng)
  const place = (slots: Slot[], items: Item[]) => {
    const next = [...items]
    return slots.map((s) => (s.done ? slot(next.shift()!) : s))
  }
  return { ...board, text: place(board.text, drawn), de: place(board.de, shuffle(drawn, rng)), deck: rest }
}
