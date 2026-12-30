import { addDays, type Day } from './dates'

/** Zählt aktive Tage rückwärts. Je sieben Tage darf einer fehlen. */
export function streak(activeDays: readonly Day[], today: Day): number {
  const active = new Set(activeDays)
  let day = active.has(today) ? today : addDays(today, -1)
  let count = 0
  let forgiven: Day | undefined

  for (;;) {
    if (active.has(day)) {
      count++
    } else {
      const allowed = !forgiven || day <= addDays(forgiven, -7)
      if (!allowed || !active.has(addDays(day, -1))) return count
      forgiven = day
    }
    day = addDays(day, -1)
  }
}

export type StreakTier = { id: 'clay' | 'terracotta' | 'glaze' | 'cobalt' | 'majolica' | 'lustre' | 'mosaic' | 'goldmosaic'; name: string; days: number }

/** Vom rohen Ton zum Goldmosaik, aufsteigend. Die Stufen ergeben sich aus der Serie und werden nicht gespeichert. */
export const STREAK_TIERS: StreakTier[] = [
  { id: 'clay', name: 'Ton', days: 3 },
  { id: 'terracotta', name: 'Terrakotta', days: 7 },
  { id: 'glaze', name: 'Glasur', days: 14 },
  { id: 'cobalt', name: 'Kobalt', days: 30 },
  { id: 'majolica', name: 'Majolika', days: 60 },
  { id: 'lustre', name: 'Lüster', days: 100 },
  { id: 'mosaic', name: 'Mosaik', days: 180 },
  { id: 'goldmosaic', name: 'Goldmosaik', days: 365 },
]

export const streakTierOf = (days: number) => STREAK_TIERS.findLast((t) => days >= t.days)

export const nextStreakTier = (days: number) => STREAK_TIERS.find((t) => days < t.days)
