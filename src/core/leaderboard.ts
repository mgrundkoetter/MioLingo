import { z } from 'zod'
import { weekOf, type Day } from './dates'

// Gemeinsame Regeln der App und des Dienstes in rangliste/.

/** So viele Paare schafft in 90 Sekunden niemand. */
export const MAX_PAIRS = 150

export const MAX_NAME = 20

/** Ohne Zeichen, die sich verwechseln lassen wie 0 und O. */
const ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'
const GROUP = new RegExp(`^[${ALPHABET}]{8}$`)

/** Wer wenige Wörter kennt, sieht oft dieselben und ist damit schneller. Verglichen wird deshalb nur innerhalb einer Klasse. */
export const CLASSES = [
  { level: 1, name: 'Bis 100 Wörter', words: 100 },
  { level: 2, name: '101 bis 300 Wörter', words: 300 },
  { level: 3, name: 'Über 300 Wörter', words: Infinity },
]

export const levelOf = (words: number) => CLASSES.find((c) => words <= c.words)!.level

export const weekStart = (day: Day): Day => weekOf(day)[0]!

export const nameSchema = z
  .string()
  .trim()
  .max(MAX_NAME)
  .regex(/^[\p{L}\p{M}\p{N} .'’_-]+$/u)

/** Mehr Wörter kann in einer Woche niemand festigen. */
const MAX_WORDS = 1000

const device = z.uuid()
const language = z.string().regex(/^[a-z]{2}$/)
const week = z.iso.date().refine((day) => weekStart(day) === day)

export const resultSchema = z.object({ language, week, level: z.int().min(1).max(CLASSES.length), pairs: z.int().min(1).max(MAX_PAIRS) })
export const memberSchema = z.object({ device, group: z.string().regex(GROUP), name: nameSchema })
export const reportSchema = z.object({ ...memberSchema.shape, ...resultSchema.shape })
export const listSchema = z.object({ device, group: memberSchema.shape.group, week })
export const deleteSchema = z.object({ device })
export const renameSchema = z.object({ device, name: nameSchema })

/** `days` trägt je Wochentag ein Bit, der Montag steht ganz rechts. `words` sind in dieser Woche gefestigte Wörter. */
const weekReportSchema = z.object({ week, days: z.int().min(1).max(127), words: z.int().min(0).max(MAX_WORDS), streak: z.int().min(0).max(9999) })
export const weekSchema = z.object({ ...memberSchema.shape, ...weekReportSchema.shape })

/** Lerntage und Serie hat nur, wer sie teilt. */
const entrySchema = z.object({ name: z.string(), language, level: z.number(), pairs: z.number(), own: z.boolean(), days: z.number().nullish(), streak: z.number().nullish() })
export const entriesSchema = z.array(entrySchema)

const weekEntrySchema = z.object({ name: z.string(), days: z.number(), words: z.number(), streak: z.number(), own: z.boolean() })
export const weekEntriesSchema = z.array(weekEntrySchema)

export type Result = z.infer<typeof resultSchema>
export type Member = z.infer<typeof memberSchema>
export type Entry = z.infer<typeof entrySchema>
export type WeekReport = z.infer<typeof weekReportSchema>
export type WeekEntry = z.infer<typeof weekEntrySchema>

/** Gleiche Ergebnisse teilen sich einen Platz. */
export const ranked = <T extends { name: string }>(entries: T[], score: (entry: T) => number) =>
  entries.toSorted((a, b) => score(b) - score(a) || a.name.localeCompare(b.name)).map((entry) => ({ ...entry, rank: 1 + entries.filter((e) => score(e) > score(entry)).length }))

export const newGroup = (bytes: Uint8Array) => Array.from(bytes.slice(0, 8), (byte) => ALPHABET[byte % ALPHABET.length]).join('')

export const showGroup = (group: string) => `${group.slice(0, 4)}-${group.slice(4)}`

/** Nimmt den Code auch klein geschrieben, mit Strich oder Leerzeichen. */
export function readGroup(input: string): string | undefined {
  const group = input.toUpperCase().replace(/[\s-]/g, '')
  return GROUP.test(group) ? group : undefined
}

/** Je Woche, Sprache und Klasse wartet nur das beste Ergebnis. */
export function addResult(waiting: Result[], result: Result): Result[] {
  const same = (r: Result) => r.language === result.language && r.week === result.week && r.level === result.level
  const best = Math.max(result.pairs, ...waiting.filter(same).map((r) => r.pairs))
  return [...waiting.filter((r) => !same(r)), { ...result, pairs: best }]
}
