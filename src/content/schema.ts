import { z } from 'zod'
import { LOOKS } from '#sprache/looks'

const id = z.string().regex(/^[a-z0-9-]+$/)
const text = z.string().trim().min(1)

const word = z.strictObject({ id, text, de: text })

const sentence = z.strictObject({
  id,
  text,
  de: text,

  /** Weitere richtige Antworten. */
  alt: z.array(text).optional(),

  /** Lückenwort, danach falsche Optionen. */
  gap: z.array(text).min(3).optional(),

  /** Ein Satz, der die Lücke begründet. */
  why: text.optional(),

  /** ID der Regel dahinter, aus dieser oder einer früheren Lektion. */
  rule: id.optional(),
})

const rule = z.strictObject({
  id,
  title: text,
  text: z.array(text).min(1).max(3),
  examples: z.array(z.strictObject({ text, de: text })).min(2),

  /** Merkhilfe oder häufige Falle. */
  note: text.optional(),
})

/** Frage auf Deutsch, die erste Option ist richtig. */
const question = z.strictObject({ q: text, options: z.array(text).length(3) })

const lesson = z.strictObject({
  rule,

  /** Rätselfrage vor der Regel zu Sätzen aus dieser Lektion */
  discover: question.extend({ sentences: z.array(id).min(1).max(2) }),
  words: z.array(word).min(4),
  sentences: z.array(sentence).min(1),
})

const voice = z.enum(Object.keys(LOOKS))

/** Das Gegenüber spricht, oder man wählt die eigene Antwort. Die erste Option ist richtig. */
const turn = z.union([
  z.strictObject({ text, de: text }),
  z.strictObject({ de: text, options: z.array(text).length(3), why: text }),
])

const dialog = z.strictObject({ title: text, setting: text, partner: voice, turns: z.array(turn).min(4) })

const line = z.strictObject({ text, de: text, voice: voice.optional() })

const story = z.strictObject({ title: text, lines: z.array(line).min(5), questions: z.array(question).min(2) })

/** Hörstück aus dem Alltag, etwa eine Durchsage oder eine Sprachnachricht. */
/** Bekannte Figur, die das ganze Stück spricht. Fremde bleiben ohne Gesicht. */
const figure = voice.optional()

const listening = z.strictObject({
  title: text,
  setting: text,
  figure,
  lines: z.array(line).min(5),

  /** Frage zum Ganzen nach dem ersten Hören */
  gist: question,

  /** Fragen zu Einzelheiten nach dem zweiten Hören */
  details: z.array(question).min(2),

  /** Kernpunkte zum Abhaken nach dem Wiedergeben */
  points: z.array(text).min(3),
})

/** Lesetext ohne neue Regel, der zehn weitere Wörter einführt. */
const reading = z.strictObject({ title: text, words: z.array(word).length(10), lines: z.array(line).min(6), questions: z.array(question).min(2) })

/** Freie Sprechaufgabe mit Stichpunkten und Beispielantwort. */
const tell = z.strictObject({
  title: text,
  task: text,
  voice,
  cues: z.array(z.strictObject({ de: text, text })).min(2),
  lines: z.array(z.strictObject({ text, de: text })).min(2),
})

export const unitSchema = z.strictObject({
  id,
  title: text,
  subtitle: text,

  /** 1 Auffrischen, 2 Alltag, 3 Erzählen, 4 Vertiefen */
  stage: z.number().int().min(1),

  /** Gehört nur zum Schulpfad und zu keinem Stufentest */
  schoolOnly: z.literal(true).optional(),

  /** Bildtitel und zwei bis vier Sätze zum Motiv. Beides erscheint erst mit dem fertigen Bild, das unter pictures liegt. */
  picture: z.strictObject({ text, de: text, about: text }),
  lessons: z.array(lesson).min(1),
  dialog,
  story,
  listening,
  reading,

  /** Pflicht ab Stufe 3 */
  tell: tell.optional(),

  /** Wort für Wort übersetzt, je Zeile mit gleich vielen Wörtern wie im Original */
  literal: z.strictObject({ dialog: z.array(text), story: z.array(text), listening: z.array(text), reading: z.array(text) }),
})

/** Freie Aufgabe im Stufentest, die man anhand der Punkte selbst prüft */
const examTask = z.strictObject({ task: text, voice, points: z.array(text).length(3), lines: z.array(line).min(2) })

export const examSchema = z.strictObject({
  stage: z.number().int().min(1),
  listening: z.strictObject({ title: text, setting: text, figure, voice, lines: z.array(line).min(5), questions: z.array(question).length(4) }),
  writing: examTask,
  speaking: examTask,
})

/** Lektionen wie `my-town/3` oder ganze Einheiten wie `my-town` */
const topic = z.strictObject({ id, title: text, lessons: z.array(z.string().regex(/^[a-z0-9-]+(\/\d)?$/)).min(1) })

/** Lernpfad für den Unterricht: Einheiten je Klasse und ein Verzeichnis der Themen */
export const schoolSchema = z.strictObject({
  title: text,
  source: z.strictObject({ title: text, url: z.url() }),

  /** Hinweis zu den Klassen, etwa ab wann die Sprache unterrichtet wird */
  note: text.optional(),
  grades: z.array(z.strictObject({ title: text, units: z.array(id).min(1), grammar: z.array(topic).min(1), themes: z.array(topic).min(1) })).min(1),
})

export type ExamSource = z.infer<typeof examSchema>

/** Stellt eine der wiederkehrenden Figuren vor. */
export const figureSchema = z.strictObject({ voice, name: text, text, de: text })

export type Voice = z.infer<typeof voice>
export type UnitSource = z.infer<typeof unitSchema>
export type WordSource = z.infer<typeof word>
export type SentenceSource = z.infer<typeof sentence>
export type DialogSource = z.infer<typeof dialog>
export type StorySource = z.infer<typeof story>
export type ListeningSource = z.infer<typeof listening>
export type Question = z.infer<typeof question>
export type ReadingSource = z.infer<typeof reading>
export type LiteralSource = UnitSource['literal']
export type TellSource = z.infer<typeof tell>
export type Rule = z.infer<typeof rule>
