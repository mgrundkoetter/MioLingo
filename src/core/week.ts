import { addDays, weekOf, type Day } from './dates'
import type { WeekEntry, WeekReport } from './leaderboard'
import type { Progress } from './progress'
import { SECURE_LEVEL, securedOn } from './srs'
import { streak } from './streak'

/** Sätze heißen in jeder Sprache s01, s02 und so weiter. Der Inhaltstest prüft das. */
export const isSentenceId = (itemId: string) => /\.s\d+$/.test(itemId)

/** Fasst die Lernstände aller Sprachen zusammen. Ohne Lerntag in dieser Woche gibt es nichts zu melden. */
export function weekReport(progresses: Pick<Progress, 'cards' | 'days'>[], today: Day): WeekReport | undefined {
  const week = weekOf(today)
  const active = [...new Set(progresses.flatMap((p) => p.days))]
  const days = week.reduce((mask, day, i) => (active.includes(day) ? mask | (1 << i) : mask), 0)
  if (!days) return undefined
  const words = progresses
    .flatMap((p) => Object.entries(p.cards))
    .filter(([id, card]) => !isSentenceId(id) && card.level === SECURE_LEVEL && week.includes(securedOn(card))).length
  return { week: week[0]!, days, words, streak: streak(active, today) }
}

export const activeDays = (days: number) => Array.from({ length: 7 }, (_, i) => (days & (1 << i)) > 0)

export const dayCount = (days: number) => activeDays(days).filter(Boolean).length

/** Eine gemeldete Serie gilt nur, solange höchstens ein Tag fehlt. Wer aufhört, meldet auch nichts mehr. */
export function currentStreak({ days, streak }: Pick<WeekEntry, 'days' | 'streak'>, week: Day, today: Day) {
  const last = addDays(week, activeDays(days).lastIndexOf(true))
  return last >= addDays(today, -2) ? streak : 0
}

/** Bei gleich vielen Wörtern zählen die Lerntage. */
export const weekScore = ({ words, days }: Pick<WeekEntry, 'words' | 'days'>) => words * 8 + dayCount(days)

/** Gemeinsame Ziele der Gruppe. Nach jedem erreichten kommt das nächste, deshalb passt es für kleine und große Gruppen. */
export const GOALS = [25, 50, 100, 150, 200, 300, 400, 500, 750, 1000]

export function groupGoal(entries: Pick<WeekEntry, 'words'>[]) {
  const words = entries.reduce((sum, e) => sum + e.words, 0)
  return { words, goal: GOALS.find((g) => words < g) ?? GOALS.at(-1)!, reached: GOALS.findLast((g) => words >= g) }
}
