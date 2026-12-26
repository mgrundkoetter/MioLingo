import { unitSchema, type DialogSource, type ListeningSource, type Question, type Rule, type SentenceSource, type StorySource, type TellSource, type UnitSource } from './schema'

export type { Question }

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

export type Discovery = { items: Item[]; question: Question }
export type Lesson = { id: string; number: number; unitId: string; rule: Rule; discovery?: Discovery; words: Item[]; sentences: Item[] }

export type Turn = { audioId: string; de: string; it: string; options?: string[]; why?: string }
export type Line = { audioId: string; it: string; de: string }

type SceneBase = { id: string; unitId: string; title: string }
export type Dialog = SceneBase & { kind: 'dialog'; setting: string; turns: Turn[] }
export type Roleplay = SceneBase & { kind: 'roleplay'; setting: string; turns: Turn[] }
export type Story = SceneBase & { kind: 'story'; lines: Line[]; questions: Question[] }
export type Listening = SceneBase & Omit<ListeningSource, 'lines'> & { kind: 'listening'; lines: Line[] }
export type Tell = SceneBase & { kind: 'tell'; task: string; cues: TellSource['cues']; lines: Line[] }
export type Scene = Dialog | Roleplay | Story | Listening | Tell

export type Unit = {
  id: string
  title: string
  subtitle: string
  stage: number
  picture: UnitSource['picture']
  lessons: Lesson[]
  dialog: Dialog
  roleplay: Roleplay
  story: Story
  listening?: Listening
  tell?: Tell
}

const buildDialog = (unitId: string, { title, setting, turns }: DialogSource): Dialog => ({
  id: `${unitId}/dialog`,
  kind: 'dialog',
  unitId,
  title,
  setting,
  turns: turns.map((turn, i) => ({
    ...turn,
    it: 'options' in turn ? turn.options[0]! : turn.it,
    audioId: `${unitId}.dialog-${i + 1}`,
  })),
})

const buildStory = (unitId: string, { title, lines, questions }: StorySource): Story => ({
  id: `${unitId}/story`,
  kind: 'story',
  unitId,
  title,
  lines: lines.map(({ it, de }, i) => ({ it, de, audioId: `${unitId}.story-${i + 1}` })),
  questions,
})

const buildListening = (unitId: string, source: ListeningSource): Listening => ({
  ...source,
  id: `${unitId}/listening`,
  kind: 'listening',
  unitId,
  lines: source.lines.map(({ it, de }, i) => ({ it, de, audioId: `${unitId}.listening-${i + 1}` })),
})

const buildTell = (unitId: string, { title, task, cues, lines }: TellSource): Tell => ({
  id: `${unitId}/tell`,
  kind: 'tell',
  unitId,
  title,
  task,
  cues,
  lines: lines.map(({ it, de }, i) => ({ it, de, audioId: `${unitId}.tell-${i + 1}` })),
})

/** `synonyms` nennt zu jeder deutschen Bedeutung alle italienischen Wörter. */
export function buildUnit(source: UnitSource, rules: Map<string, Rule>, synonyms: Map<string, string[]>): Unit {
  const item = (kind: Item['kind'], raw: SentenceSource): Item => ({
    ...raw,
    kind,
    alt: raw.alt ?? [],
    rule: raw.rule ? rules.get(raw.rule) : undefined,
    id: `${source.id}.${raw.id}`,
    unitId: source.id,
  })

  const dialog = buildDialog(source.id, source.dialog)
  const buildLesson = (lesson: UnitSource['lessons'][number], i: number): Lesson => {
    const sentences = lesson.sentences.map((s) => item('sentence', s))
    const { discover } = lesson
    return {
      id: `${source.id}/${i + 1}`,
      number: i + 1,
      unitId: source.id,
      rule: lesson.rule,
      discovery: discover && {
        question: { q: discover.q, options: discover.options },
        items: sentences.filter((s) => discover.sentences.some((id) => s.id === `${source.id}.${id}`)),
      },
      words: lesson.words.map((w) => item('word', { ...w, alt: synonyms.get(w.de)?.filter((it) => it !== w.it) })),
      sentences,
    }
  }

  return {
    ...source,
    lessons: source.lessons.map(buildLesson),
    dialog,
    roleplay: { ...dialog, kind: 'roleplay', id: `${source.id}/roleplay` },
    story: buildStory(source.id, source.story),
    listening: source.listening && buildListening(source.id, source.listening),
    tell: source.tell && buildTell(source.id, source.tell),
  }
}

export const lessonItems = (lesson: Lesson) => [...lesson.words, ...lesson.sentences]
export const unitItems = (unit: Unit) => unit.lessons.flatMap(lessonItems)

export const unitScenes = (unit: Unit): Scene[] => 
  [unit.dialog, unit.roleplay, unit.story, unit.listening, unit.tell].filter((scene) => scene !== undefined)

export const sceneLines = (scene: Scene): Line[] => ('turns' in scene ? scene.turns : scene.lines)

/** Alles, was in einer Einheit zu hören ist. */
export const unitAudio = (unit: Unit) => [
  ...new Set([
    ...unitItems(unit).map((i) => i.id),
    ...unitScenes(unit)
      .flatMap(sceneLines)
      .map((l) => l.audioId),
  ]),
]

const files = import.meta.glob<unknown>('/content/units/*.yaml', { eager: true, import: 'default' })

export const sources: UnitSource[] = Object.keys(files)
  .sort()
  .map((path) => unitSchema.parse(files[path]))

const rules = new Map(sources.flatMap((u) => u.lessons).map(({ rule }) => [rule.id, rule]))

const synonyms = new Map<string, string[]>()
for (const { it, de } of sources.flatMap((u) => u.lessons).flatMap((l) => l.words)) synonyms.set(de, [...(synonyms.get(de) ?? []), it])

export const units: Unit[] = sources.map((source) => buildUnit(source, rules, synonyms))
