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
