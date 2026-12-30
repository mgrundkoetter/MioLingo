import { addDays, type Day } from './dates'

export type Card = { level: number; due: Day }

/** Tage bis zur nächsten Wiederholung je Stufe. */
const INTERVALS = [1, 3, 7, 14, 30, 60, 120]

export const MAX_LEVEL = INTERVALS.length
export const SECURE_LEVEL = 4

const at = (level: number, today: Day): Card => ({ level, due: addDays(today, INTERVALS[level - 1]!) })

/** Seit wann eine Karte auf SECURE_LEVEL sicher ist. Dorthin führt nur eine richtige Wiederholung, denn Fehler enden tiefer. */
export const securedOn = (card: Card): Day => addDays(card.due, -INTERVALS[SECURE_LEVEL - 1]!)

export const isDue = (card: Card, today: Day) => card.due <= today
export const isSecure = (card: Card) => card.level >= SECURE_LEVEL

/** Üben vor dem Termin hebt die Stufe nicht, ein Fehler senkt sie immer. */
export function review(card: Card | undefined, correct: boolean, today: Day): Card {
  if (!card) return at(1, today)
  if (!correct) return at(Math.max(1, Math.floor(card.level / 2)), today)
  if (!isDue(card, today)) return card
  return at(Math.min(MAX_LEVEL, card.level + 1), today)
}
