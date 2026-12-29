import { language } from '../language'
import { examSchema, figureSchema, schoolSchema, unitSchema, type DialogSource, type ExamSource, type ListeningSource, type LiteralSource, type Question, type ReadingSource, type Rule, type SentenceSource, type StorySource, type TellSource, type UnitSource, type Voice, type WordSource } from './schema'

export type { Question, Voice }

export type Item = {
  id: string
  kind: 'word' | 'sentence'
  text: string
  de: string
  alt: string[]
  gap?: string[]
  why?: string
  rule?: Rule
  unitId: string
}

export type Discovery = { items: Item[]; question: Question }
export type Lesson = { id: string; number: number; unitId: string; rule: Rule; discovery: Discovery; words: Item[]; sentences: Item[] }

export type Turn = Line & { options?: string[]; why?: string }
export type Line = { audioId: string; text: string; de: string; literal?: string; voice?: Voice }

type SceneBase = { id: string; unitId: string; title: string }
export type Dialog = SceneBase & { kind: 'dialog'; setting: string; partner: Voice; turns: Turn[] }
export type Roleplay = SceneBase & { kind: 'roleplay'; setting: string; partner: Voice; turns: Turn[] }
export type Story = SceneBase & { kind: 'story'; lines: Line[]; questions: Question[] }
export type Listening = SceneBase & Omit<ListeningSource, 'lines'> & { kind: 'listening'; lines: Line[]; retellTranslated: boolean }
export type Tell = SceneBase & { kind: 'tell'; task: string; cues: TellSource['cues']; lines: Line[] }
export type Reading = SceneBase & { kind: 'reading'; words: Item[]; lines: Line[]; questions: Question[] }
export type Scene = Dialog | Roleplay | Story | Listening | Reading | Tell

export type ExamTask = { task: string; points: string[]; lines: Line[] }
export type Exam = {
  id: string
  stage: number
  listening: { title: string; setting: string; figure?: Voice; lines: Line[]; questions: Question[] }
  writing: ExamTask
  speaking: ExamTask
}

export type Unit = {
  id: string
  title: string
  subtitle: string
  stage: number

  /** Gehört nur zum Schulpfad */
  schoolOnly?: boolean
  picture: UnitSource['picture']
  lessons: Lesson[]
  dialog: Dialog
  roleplay: Roleplay
  story: Story
  listening: Listening
  reading: Reading
  tell?: Tell
}

const buildDialog = (unitId: string, { title, setting, partner, turns }: DialogSource, literal: LiteralSource['dialog']): Dialog => ({
  id: `${unitId}/dialog`,
  kind: 'dialog',
  unitId,
  title,
  setting,
  partner,
  turns: turns.map((turn, i) => ({
    ...turn,
    text: 'options' in turn ? turn.options[0]! : turn.text,
    literal: literal[i],
    audioId: `${unitId}.dialog-${i + 1}`,
  })),
})

/** Erzählt die Geschichten. */
export const NARRATOR: Voice = language.narrator

const buildStory = (unitId: string, { title, lines, questions }: StorySource, literal: LiteralSource['story']): Story => ({
  id: `${unitId}/story`,
  kind: 'story',
  unitId,
  title,
  lines: lines.map(({ text, de, voice = NARRATOR }, i) => ({ text, de, voice, literal: literal[i], audioId: `${unitId}.story-${i + 1}` })),
  questions,
})

/** Ab dieser Stufe gibt man das Gehörte in der gelernten Sprache wieder. */
const RETELL_STAGE = 3

const buildListening = (unitId: string, source: ListeningSource, literal: LiteralSource['listening'], stage: number): Listening => ({
  ...source,
  id: `${unitId}/listening`,
  kind: 'listening',
  unitId,
  retellTranslated: stage < RETELL_STAGE,
  lines: source.lines.map(({ text, de }, i) => ({ text, de, literal: literal[i], audioId: `${unitId}.listening-${i + 1}` })),
})

const buildReading = (unitId: string, { title, lines, questions }: ReadingSource, words: Item[], literal: LiteralSource['reading']): Reading => ({
  id: `${unitId}/reading`,
  kind: 'reading',
  unitId,
  title,
  words,
  lines: lines.map(({ text, de }, i) => ({ text, de, literal: literal[i], audioId: `${unitId}.reading-${i + 1}` })),
  questions,
})

const buildTell = (unitId: string, { title, task, cues, lines }: TellSource): Tell => ({
  id: `${unitId}/tell`,
  kind: 'tell',
  unitId,
  title,
  task,
  cues,
  lines: lines.map(({ text, de }, i) => ({ text, de, audioId: `${unitId}.tell-${i + 1}` })),
})

/** `synonyms` nennt zu jeder deutschen Bedeutung alle Wörter. */
export function buildUnit(source: UnitSource, rules: Map<string, Rule>, synonyms: Map<string, string[]>): Unit {
  const item = (kind: Item['kind'], raw: SentenceSource): Item => ({
    ...raw,
    kind,
    alt: raw.alt ?? [],
    rule: raw.rule ? rules.get(raw.rule) : undefined,
    id: `${source.id}.${raw.id}`,
    unitId: source.id,
  })

  const word = (w: WordSource) => item('word', { ...w, alt: synonyms.get(w.de)?.filter((text) => text !== w.text) })
  const dialog = buildDialog(source.id, source.dialog, source.literal.dialog)
  const buildLesson = (lesson: UnitSource['lessons'][number], i: number): Lesson => {
    const sentences = lesson.sentences.map((s) => item('sentence', s))
    const { discover } = lesson
    return {
      id: `${source.id}/${i + 1}`,
      number: i + 1,
      unitId: source.id,
      rule: lesson.rule,
      discovery: {
        question: { q: discover.q, options: discover.options },
        items: sentences.filter((s) => discover.sentences.some((id) => s.id === `${source.id}.${id}`)),
      },
      words: lesson.words.map(word),
      sentences,
    }
  }

  return {
    ...source,
    lessons: source.lessons.map(buildLesson),
    dialog,
    roleplay: { ...dialog, kind: 'roleplay', id: `${source.id}/roleplay` },
    story: buildStory(source.id, source.story, source.literal.story),
    listening: buildListening(source.id, source.listening, source.literal.listening, source.stage),
    reading: buildReading(source.id, source.reading, source.reading.words.map(word), source.literal.reading),
    tell: source.tell && buildTell(source.id, source.tell),
  }
}

export const lessonItems = (lesson: Lesson) => [...lesson.words, ...lesson.sentences]
export const unitItems = (unit: Unit) => [...unit.lessons.flatMap(lessonItems), ...unit.reading.words]
export const unitWords = (unit: Unit) => unitItems(unit).filter((i) => i.kind === 'word')

export const unitScenes = (unit: Unit): Scene[] => 
  [unit.dialog, unit.roleplay, unit.story, unit.listening, unit.reading, unit.tell].filter((scene) => scene !== undefined)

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

const files = import.meta.glob<unknown>('#sprache/units/*.yaml', { eager: true, import: 'default' })

export const sources: UnitSource[] = Object.keys(files)
  .sort()
  .map((path) => unitSchema.parse(files[path]))

const rules = new Map(sources.flatMap((u) => u.lessons).map(({ rule }) => [rule.id, rule]))

const synonyms = new Map<string, string[]>()
for (const { text, de } of sources.flatMap((u) => [...u.lessons, u.reading]).flatMap((l) => l.words)) synonyms.set(de, [...(synonyms.get(de) ?? []), text])

export const units: Unit[] = sources.map((source) => buildUnit(source, rules, synonyms))

const schoolFiles = import.meta.glob<unknown>('#sprache/school.yaml', { eager: true, import: 'default' })

const [school] = Object.values(schoolFiles).map((source) => schoolSchema.parse(source))

export type Topic = { id: string; title: string; lessons: Lesson[] }

/** Ein Abschnitt ist eine Stufe mit eigenem Test oder eine Klasse mit ihren Themen. */
export type Part = { title: string; stage?: number; units: Unit[]; grammar?: Topic[]; themes?: Topic[] }

/** Ein Lernpfad bestimmt, welche Einheiten in welcher Reihenfolge drankommen. */
export type Path = { id: 'travel' | 'school'; title: string; parts: Part[]; units: Unit[]; topics: Topic[]; source?: { title: string; url: string }; note?: string }

const unitById = (id: string) => {
  const unit = units.find((u) => u.id === id)
  if (!unit) throw new Error(`Unbekannte Einheit ${id}`)
  return unit
}

const buildTopic = ({ id, title, lessons }: { id: string; title: string; lessons: string[] }): Topic => ({
  id,
  title,
  lessons: lessons.flatMap((name) => {
    const [unitId, number] = name.split('/')
    return unitById(unitId!).lessons.filter((l) => !number || l.number === Number(number))
  }),
})

const buildPath = (path: Omit<Path, 'units' | 'topics'>): Path => ({
  ...path,
  units: path.parts.flatMap((p) => p.units),
  topics: path.parts.flatMap((p) => [...(p.grammar ?? []), ...(p.themes ?? [])]),
})

const travelUnits = units.filter((u) => !u.schoolOnly)

export const paths: Path[] = [
  buildPath({
    id: 'travel',
    title: 'Reise und Alltag',
    parts: [...new Set(travelUnits.map((u) => u.stage))].map((stage) => ({ title: `Stufe ${stage}, ${language.stages[stage - 1]}`, stage, units: travelUnits.filter((u) => u.stage === stage) })),
  }),
  ...(school
    ? [
        buildPath({
          id: 'school',
          title: school.title,
          parts: school.grades.map((g) => ({ title: g.title, units: g.units.map(unitById), grammar: g.grammar.map(buildTopic), themes: g.themes.map(buildTopic) })),
          source: school.source,
          note: school.note,
        }),
      ]
    : []),
]

const examFiles = import.meta.glob<ExamSource[]>('#sprache/exams.yaml', { eager: true, import: 'default' })

const buildExam = (source: ExamSource): Exam => {
  const id = `exam-${source.stage}`
  const part = <P extends { lines: { text: string; de: string }[] }>(name: string, { lines, ...rest }: P) => ({
    ...rest,
    lines: lines.map(({ text, de }, i): Line => ({ text, de, audioId: `${id}.${name}-${i + 1}` })),
  })
  return { id, stage: source.stage, listening: part('listening', source.listening), writing: part('writing', source.writing), speaking: part('speaking', source.speaking) }
}

/** Je Stufe ein Test */
export const exams: Exam[] = Object.values(examFiles).flat().map((source) => buildExam(examSchema.parse(source)))

export const examAudio = ({ listening, writing, speaking }: Exam) => [listening, writing, speaking].flatMap((part) => part.lines).map((l) => l.audioId)

const figureFiles = import.meta.glob<unknown[]>('#sprache/figures.yaml', { eager: true, import: 'default' })

export type FigureLine = Line & { voice: Voice; name: string }

/** Die wiederkehrenden Figuren mit einem Satz, in dem sie sich vorstellen. */
export const figures: FigureLine[] = Object.values(figureFiles)
  .flat()
  .map((source) => figureSchema.parse(source))
  .map((figure) => ({ ...figure, audioId: `figure.${figure.voice}` }))
