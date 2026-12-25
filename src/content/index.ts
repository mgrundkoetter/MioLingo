import { unitSchema, type Rule, type SentenceSource, type UnitSource } from './schema'

export type Item = {
  id: string
  kind: 'word' | 'sentence'
  it: string
  de: string
  alt: string[]
  gap?: string[]
  why?: string
  rule?: Rule
  unitId: string
}

export type Lesson = { id: string; number: number; unitId: string; rule: Rule; words: Item[]; sentences: Item[] }
export type Unit = { id: string; title: string; subtitle: string; lessons: Lesson[] }

export function buildUnit(source: UnitSource, rules: Map<string, Rule>): Unit {
  const item = (kind: Item['kind'], raw: SentenceSource): Item => ({
    ...raw,
    kind,
    alt: raw.alt ?? [],
    rule: raw.rule ? rules.get(raw.rule) : undefined,
    id: `${source.id}.${raw.id}`,
    unitId: source.id,
  })

  return {
    ...source,
    lessons: source.lessons.map((lesson, i) => ({
      id: `${source.id}/${i + 1}`,
      number: i + 1,
      unitId: source.id,
      rule: lesson.rule,
      words: lesson.words.map((w) => item('word', w)),
      sentences: lesson.sentences.map((s) => item('sentence', s)),
    })),
  }
}

export const lessonItems = (lesson: Lesson) => [...lesson.words, ...lesson.sentences]
export const unitItems = (unit: Unit) => unit.lessons.flatMap(lessonItems)

const files = import.meta.glob<unknown>('/content/units/*.yaml', { eager: true, import: 'default' })

export const sources: UnitSource[] = Object.keys(files)
  .sort()
  .map((path) => unitSchema.parse(files[path]))

const rules = new Map(sources.flatMap((u) => u.lessons).map(({ rule }) => [rule.id, rule]))

export const units: Unit[] = sources.map((source) => buildUnit(source, rules))
