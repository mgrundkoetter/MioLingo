import { z } from 'zod'
import type { Day } from './dates'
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

export const finishSession = (progress: Progress, lessonId: string | undefined, today: Day): Progress => ({
  ...progress,
  days: progress.days.includes(today) ? progress.days : [...progress.days, today],
  lessons: lessonId ? { ...progress.lessons, [lessonId]: progress.lessons[lessonId] ?? today } : progress.lessons,
})
