import { z } from 'zod'

const id = z.string().regex(/^[a-z0-9-]+$/)
const text = z.string().trim().min(1)

const word = z.strictObject({ id, it: text, de: text })

const sentence = z.strictObject({
  id,
  it: text,
  de: text,

  /** Weitere richtige Antworten. */
  alt: z.array(text).optional(),

  /** Lückenwort, danach falsche Optionen. */
  gap: z.array(text).min(3).optional(),
})

const tip = z.strictObject({
  title: text,
  text,
  examples: z.array(z.strictObject({ it: text, de: text })),
})

export const unitSchema = z.strictObject({
  id,
  title: text,
  subtitle: text,
  tips: z.array(tip),
  lessons: z.array(z.strictObject({ words: z.array(word).min(4), sentences: z.array(sentence).min(1) })).min(1),
})

export type UnitSource = z.infer<typeof unitSchema>
export type Tip = z.infer<typeof tip>
