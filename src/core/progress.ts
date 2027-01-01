import { z } from 'zod'
import type { Unit } from '../content'
import { addDays, type Day } from './dates'
import { MAX_LEVEL, review } from './srs'

const day = z.string().regex(/^\d{4}-\d{2}-\d{2}$/)

const progressSchema = z.object({
  version: z.literal(1),
  cards: z.record(z.string(), z.object({ level: z.number().int().min(1).max(MAX_LEVEL), due: day })),
  lessons: z.record(z.string(), day),
  days: z.array(day),

  /** Meiste Paare im Sprint. Ältere Lernstände kennen das Feld nicht. */
  sprintBest: z.number().int().positive().optional(),

  /** Tag, an dem der Test einer Stufe zuerst bestanden wurde */
  exams: z.record(z.string(), day).optional(),

  /** Mit Üben gelegte Fliesen je Einheit. Fehlt das Feld, rechnet `keepTiles` alte Lernstände um. */
  practice: z.record(z.string(), z.number().int().nonnegative()).optional(),

  /** Gewählter Lernpfad und das Thema, das gerade im Unterricht dran ist */
  path: z.string().optional(),
  topic: z.string().optional(),
})

export type Progress = z.infer<typeof progressSchema>

export const emptyProgress = (): Progress => ({ version: 1, cards: {}, lessons: {}, days: [], practice: {} })

export const parseProgress = (json: string): Progress => progressSchema.parse(JSON.parse(json))

/** Ein Backup einer anderen Sprache enthält nur unbekannte Inhalte. */
export function belongsTo(units: Unit[], { cards, lessons }: Progress) {
  const ids = [...Object.keys(cards), ...Object.keys(lessons)]
  return !ids.length || ids.some((id) => units.some((u) => id.startsWith(`${u.id}.`) || id.startsWith(`${u.id}/`)))
}

export const grade = (progress: Progress, itemId: string, correct: boolean, today: Day): Progress => ({
  ...progress,
  cards: { ...progress.cards, [itemId]: review(progress.cards[itemId], correct, today) },
})

/** Der Sprint ist ein Spiel und ändert weder Serie noch Wiederholungen. */
export const finishSprint = (progress: Progress, solved: number): Progress =>
  solved > (progress.sprintBest ?? 0) ? { ...progress, sprintBest: solved } : progress

export const passExam = (progress: Progress, stage: number, today: Day): Progress => ({ ...progress, exams: { [stage]: today, ...progress.exams } })

/** Lektionen und Szenen stehen gemeinsam unter lessons. */
export const finishSession = (progress: Progress, finished: string[], today: Day): Progress => ({
  ...progress,
  days: progress.days.includes(today) ? progress.days : [...progress.days, today],
  lessons: { ...Object.fromEntries(finished.map((id) => [id, today])), ...progress.lessons },
})

export const PASS_RATE = 0.8

/**
 * Nur Geprüftes aus den übersprungenen Einheiten wird zur Karte. Alles auf einmal würde neue Lektionen wochenlang
 * verdrängen, und was danach kommt, führen die Lektionen selbst ein.
 */
export function skipUnits(progress: Progress, units: Unit[], results: Record<string, boolean>, today: Day): Progress {
  const cards = { ...progress.cards }
  Object.entries(results)
    .filter(([id]) => units.some((u) => id.startsWith(`${u.id}.`)))
    .forEach(([id, correct], i) => {
      if (!correct) cards[id] = review(cards[id], false, today)
      else cards[id] ??= { level: 3, due: addDays(today, 3 + i) }
    })
  const lessons = Object.fromEntries(units.flatMap((u) => u.lessons).map((l) => [l.id, today]))
  return { ...progress, cards, lessons: { ...lessons, ...progress.lessons } }
}
