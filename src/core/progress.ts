import { z } from 'zod'
import { unitItems, unitScenes, type Unit } from '../content'
import { addDays, type Day } from './dates'
import { MAX_LEVEL, review } from './srs'

const day = z.string().regex(/^\d{4}-\d{2}-\d{2}$/)

const progressSchema = z.object({
  version: z.literal(1),
  cards: z.record(z.string(), z.object({ level: z.number().int().min(1).max(MAX_LEVEL), due: day })),
  lessons: z.record(z.string(), day),
  days: z.array(day),
})

export type Progress = z.infer<typeof progressSchema>

export const emptyProgress = (): Progress => ({ version: 1, cards: {}, lessons: {}, days: [] })

export const parseProgress = (json: string): Progress => progressSchema.parse(JSON.parse(json))

export const grade = (progress: Progress, itemId: string, correct: boolean, today: Day): Progress => ({
  ...progress,
  cards: { ...progress.cards, [itemId]: review(progress.cards[itemId], correct, today) },
})

/** Lektionen, Dialoge, Geschichten und Sprechaufgaben stehen gemeinsam unter lessons. */
export const finishSession = (progress: Progress, finished: string[], today: Day): Progress => ({
  ...progress,
  days: progress.days.includes(today) ? progress.days : [...progress.days, today],
  lessons: { ...Object.fromEntries(finished.map((id) => [id, today])), ...progress.lessons },
})

export const PASS_RATE = 0.8

/** Bestanden gilt die Einheit als gekonnt, Ungeprüftes kommt über drei Wochen verteilt zur Kontrolle. */
export function skipUnit(progress: Progress, unit: Unit, results: Record<string, boolean>, today: Day): Progress {
  const cards = { ...progress.cards }
  unitItems(unit).forEach((item, i) => {
    if (results[item.id] === false) cards[item.id] = review(cards[item.id], false, today)
    else cards[item.id] ??= { level: 3, due: addDays(today, 3 + (i % 19)) }
  })
  return finishSession({ ...progress, cards }, [...unit.lessons, ...unitScenes(unit)].map((l) => l.id), today)
}
