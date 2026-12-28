import { exams, lessonItems, unitItems, unitScenes, type Dialog, type Discovery, type Exam, type Item, type Lesson, type Listening, type Reading, type Roleplay, type Scene, type Story, type Tell, type Unit } from '../content'
import { tokens } from './tokens'
import type { Rule } from '../content/schema'
import { addDays, type Day } from './dates'
import { language } from '../language'
import type { Skill, Skills } from './exam'
import type { Course } from './path'
import type { Progress } from './progress'
import { shuffle, type Rng } from './random'
import { isDue } from './srs'

export type Step =
  | { type: 'intro'; items: Item[] }
  | { type: 'discover'; discovery: Discovery }
  | { type: 'explain'; rule: Rule }
  | { type: 'pairs'; items: Item[]; graded: string[] }
  | { type: 'tiles'; item: Item; tiles: string[]; prompt: 'text' | 'audio' }
  | { type: 'gap'; item: Item; options: string[] }
  | { type: 'type'; item: Item; prompt: 'text' | 'audio' }
  | { type: 'speak'; item: Item; recall: boolean }
  | { type: 'dialog'; scene: Dialog }
  | { type: 'roleplay'; scene: Roleplay }
  | { type: 'story'; scene: Story }
  | { type: 'listening'; scene: Listening }
  | { type: 'reading'; scene: Reading }
  | { type: 'tell'; scene: Tell }
  | { type: 'exam-listening'; exam: Exam }
  | { type: 'exam-task'; exam: Exam; skill: 'writing' | 'speaking' }

export const isScene = (step: Step) => 'scene' in step

export type SessionMode =
  | { kind: 'daily' }
  | { kind: 'review' }
  | { kind: 'lesson'; lessonId: string }
  | { kind: 'scene'; sceneId: string }
  | { kind: 'test'; unitId: string }
  | { kind: 'exam'; stage: number }
  | { kind: 'topic'; lessons: Lesson[] }

/** `isNew` gilt für eine Lektion, die noch keine Fliese hat. */
export type Session = { steps: Step[]; lesson?: Lesson; isNew?: boolean; scene?: Scene; test?: Unit; exam?: { stage: number; skills: Skills } }

const REVIEWS_WITH_LESSON = 14
const REVIEWS_ONLY = 20
const PAIRS = 5

/** Ab diesem Rückstand gibt es erst wieder Neues, wenn aufgeholt ist. */
const BACKLOG = 40

/** So viele Tage nach dem Dialog kommt das Rollenspiel dazu. */
const ROLEPLAY_AFTER = 3

/** Ab dieser Stufe übersetzt man Sätze frei statt mit Kacheln und findet Wörter selbst statt sie zuzuordnen. */
const FREE_LEVEL = 3

const TEST_SENTENCES = 10

/** Sätze aus der Stufe, dazu kommen die Fragen zum Hörtext und die beiden freien Aufgaben. */
const EXAM_SENTENCES: Record<Skill, number> = { listening: 4, writing: 5, speaking: 4 }

const PRONOUNS = new Set(language.pronouns)

export function dueItems(units: Unit[], progress: Progress, today: Day): Item[] {
  return units
    .flatMap(unitItems)
    .filter((item) => progress.cards[item.id] && isDue(progress.cards[item.id]!, today))
    .sort((a, b) => progress.cards[a.id]!.due.localeCompare(progress.cards[b.id]!.due))
}

/** Begonnene Einheiten und die beiden folgenden. */
export function unitsToKeep(units: Unit[], progress: Progress, course: Course = { units, topic: [] }): Unit[] {
  const isStarted = (u: Unit) => u.lessons.some((l) => progress.lessons[l.id])
  const next = course.units.filter((u) => !u.lessons.every((l) => progress.lessons[l.id])).slice(0, 2)
  return units.filter((u) => isStarted(u) || next.includes(u) || course.topic.some((l) => l.unitId === u.id))
}

/** Position der ersten Einheit, in der noch Lektionen offen sind. Sind alle geschafft, die Zahl der Einheiten. */
export function firstOpenUnit(units: Unit[], progress: Progress) {
  const at = units.findIndex((u) => !u.lessons.every((l) => progress.lessons[l.id]))
  return at < 0 ? units.length : at
}

export const nextLesson = (units: Unit[], progress: Progress, topic: Lesson[] = []): Lesson | undefined =>
  [...topic, ...units.flatMap((u) => u.lessons)].find((l) => !progress.lessons[l.id])

/** Der Dialog kommt nach der dritten Lektion einer Einheit, das Rollenspiel nach dem Dialog, alles andere nach der letzten Lektion. */
export function openScenes(unit: Unit, progress: Progress): Scene[] {
  const done = unit.lessons.filter((l) => progress.lessons[l.id]).length
  return unitScenes(unit).filter((s) => {
    if (s.kind === 'roleplay') return !!progress.lessons[unit.dialog.id]
    return done >= (s.kind === 'dialog' ? 3 : unit.lessons.length)
  })
}

/** Die neueste Einheit zuerst, damit Szenen übersprungener Einheiten die aktuellen nicht aufhalten. */
export function nextScene(units: Unit[], progress: Progress, today: Day, topic?: Lesson[]): Scene | undefined {
  const lesson = nextLesson(units, progress, topic)
  const previous = units[units.findIndex((u) => u.id === lesson?.unitId) - 1]
  const isRipe = (s: Scene) => {
    if (s.kind === 'roleplay') return addDays(progress.lessons[`${s.unitId}/dialog`]!, ROLEPLAY_AFTER) <= today

    // Lesetexte bringen neue Wörter. Die von früher übersprungenen Einheiten sollen neue Lektionen nicht verdrängen.
    return s.kind !== 'reading' || !lesson || s.unitId === previous?.id
  }
  return units
    .toReversed()
    .flatMap((u) => openScenes(u, progress))
    .find((s) => !progress.lessons[s.id] && isRipe(s))
}

/** Was die tägliche Sitzung Neues bringt. Ein Lesetext hat eigene neue Wörter und ersetzt deshalb die Lektion. */
export function nextUp(units: Unit[], progress: Progress, today: Day, topic?: Lesson[]): { lesson?: Lesson; scene?: Scene } {
  const scene = nextScene(units, progress, today, topic)
  return { lesson: scene?.kind === 'reading' ? undefined : nextLesson(units, progress, topic), scene }
}

/** Bekannte Texte für den Hörmodus. */
export const heardScenes = (units: Unit[], progress: Progress): Scene[] =>
  units.flatMap(unitScenes).filter((s) => ['dialog', 'story', 'listening', 'reading'].includes(s.kind) && progress.lessons[s.id])

const introSteps = (words: Item[]): Step[] => [
  { type: 'intro', items: words },
  { type: 'pairs', items: words, graded: words.map((w) => w.id) },
]

function sceneSteps(scene: Scene): Step[] {
  if (scene.kind === 'reading') return [...introSteps(scene.words.slice(0, PAIRS)), ...introSteps(scene.words.slice(PAIRS)), sceneStep(scene)]
  return [sceneStep(scene)]
}

function sceneStep(scene: Scene): Step {
  switch (scene.kind) {
    case 'dialog':
      return { type: 'dialog', scene }
    case 'roleplay':
      return { type: 'roleplay', scene }
    case 'story':
      return { type: 'story', scene }
    case 'listening':
      return { type: 'listening', scene }
    case 'reading':
      return { type: 'reading', scene }
    case 'tell':
      return { type: 'tell', scene }
  }
}

/** Kleinschreibung am Satzanfang, damit die Kachel nicht verrät, wo sie hingehört. */
function answerTiles(item: Item): string[] {
  const [first = '', ...rest] = tokens(item.text)
  const isName = tokens(item.de).includes(first) || language.capitals.includes(first)
  return [isName ? first : first.toLowerCase(), ...rest]
}

function tilesFor(item: Item, unit: Unit, rng: Rng): string[] {
  const answer = answerTiles(item)
  const taken = new Set([item.text, ...item.alt].flatMap(tokens).map((t) => t.toLowerCase()))
  const others = unit.lessons
    .flatMap((l) => l.sentences)
    .flatMap(answerTiles)
    .filter((t) => !taken.has(t.toLowerCase()) && !PRONOUNS.has(t.toLowerCase()))
  const extra = shuffle([...new Set(others)], rng).slice(0, answer.length < 4 ? 2 : 3)
  return shuffle([...answer, ...extra], rng)
}

const ROTATION = ['tiles', 'listen', 'gap', 'speak'] as const

/**
 * Wechselt die Übungstypen ab. Passt der nächste Typ nicht, weil der Satz keine
 * Lücke hat, rückt der übernächste vor und die Lücke kommt beim nächsten Satz.
 * In Lektionen wird spätestens der letzte Satz mit Lücke zur Lückenübung.
 */
function sentenceSteps(sentences: Item[], offset: number, levelOf: (i: Item) => number, unitOf: (i: Item) => Unit, rng: Rng, isLesson = false): Step[] {
  const queue = sentences.concat(sentences).map((_, i) => ROTATION[(i + offset) % ROTATION.length]!)

  const lastGap = sentences.findLastIndex((s) => s.gap)
  let gapUsed = !isLesson

  return sentences.map((item, i): Step => {
    const needsGap = i === lastGap && !gapUsed
    const at = queue.findIndex((type) => (needsGap ? type === 'gap' : type !== 'gap' || item.gap))
    const [type] = queue.splice(Math.max(at, 0), 1)
    gapUsed ||= type === 'gap'
    const tiles = () => tilesFor(item, unitOf(item), rng)

    if (type === 'speak') return { type, item, recall: levelOf(item) >= 2 }
    if (type === 'gap' && item.gap) return { type, item, options: shuffle(item.gap, rng) }
    if (type === 'listen') return levelOf(item) < 2 ? { type: 'tiles', item, tiles: tiles(), prompt: 'audio' } : { type: 'type', item, prompt: 'audio' }
    if (levelOf(item) >= FREE_LEVEL) return { type: 'type', item, prompt: 'text' }
    return { type: 'tiles', item, tiles: tiles(), prompt: 'text' }
  })
}

/** Fällige Wörter als Paare. Zu kleine Gruppen werden mit bekannten Wörtern aufgefüllt. */
function wordSteps(words: Item[], known: Item[], rng: Rng): Step[] {
  const steps: Step[] = []
  for (let i = 0; i < words.length; i += PAIRS) {
    const group = words.slice(i, i + PAIRS)
    const graded = group.map((w) => w.id)
    for (const word of shuffle(known, rng)) {
      if (group.length >= PAIRS) break
      if (!words.includes(word) && !group.some((g) => g.de === word.de || g.text === word.text)) group.push(word)
    }
    steps.push({ type: 'pairs', items: group, graded })
  }
  return steps
}

/** Sichere Wörter sagt oder schreibt man selbst. Die Stufe zählt mit, damit sich beides auch bei einzelnen Wörtern abwechselt. */
const recallSteps = (words: Item[], levelOf: (i: Item) => number): Step[] =>
  words.map((item, i) => ((i + levelOf(item)) % 2 ? { type: 'speak', item, recall: true } : { type: 'type', item, prompt: 'text' }))

/** Querschnitt durch eine Einheit, ohne Sprechen, weil man sich dabei selbst bewertet. */
function testSteps(unit: Unit, rng: Rng): Step[] {
  const words = shuffle(unit.lessons.flatMap((l) => l.words), rng).slice(0, 2 * PAIRS)
  const sentences = shuffle(unit.lessons.flatMap((l) => l.sentences), rng).slice(0, TEST_SENTENCES)
  return [
    ...wordSteps(words, [], rng),
    ...sentences.map((item, i): Step => {
      if (i % 3 === 0 && item.gap) return { type: 'gap', item, options: shuffle(item.gap, rng) }
      return { type: 'tiles', item, tiles: tilesFor(item, unit, rng), prompt: i % 3 === 1 ? 'audio' : 'text' }
    }),
  ]
}

/** Eine Runde der Einstufung: bauen, Lücke, hören. Ohne Ton wird auch der letzte Satz übersetzt. */
export function placementSteps(unit: Unit, sound: boolean, rng: Rng): Extract<Step, { type: 'tiles' | 'gap' }>[] {
  const sentences = shuffle(unit.lessons.flatMap((l) => l.sentences), rng)
  const gap = sentences.find((s) => s.gap)!
  const [built, heard] = sentences.filter((s) => s !== gap)
  return [
    { type: 'tiles', item: built!, tiles: tilesFor(built!, unit, rng), prompt: 'text' },
    { type: 'gap', item: gap, options: shuffle(gap.gap!, rng) },
    { type: 'tiles', item: heard!, tiles: tilesFor(heard!, unit, rng), prompt: sound ? 'audio' : 'text' },
  ]
}

/** Hören, Schreiben, Sprechen: jeweils einzelne Sätze der Stufe und eine größere Aufgabe. */
function examSession(units: Unit[], exam: Exam, rng: Rng): Session {
  const sentences = shuffle(units.filter((u) => u.stage === exam.stage && !u.schoolOnly).flatMap((u) => u.lessons).flatMap((l) => l.sentences), rng)
  const skills: Skills = {}
  const take = (skill: Skill, toStep: (item: Item) => Step) =>
    sentences.splice(0, EXAM_SENTENCES[skill]).map((item) => {
      skills[item.id] = skill
      return toStep(item)
    })
  for (const i of exam.listening.questions.keys()) skills[examResultId(exam, 'listening', i)] = 'listening'
  for (const skill of ['writing', 'speaking'] as const) for (const i of exam[skill].points.keys()) skills[examResultId(exam, skill, i)] = skill

  const steps: Step[] = [
    { type: 'exam-listening', exam },
    ...take('listening', (item) => ({ type: 'type', item, prompt: 'audio' })),
    ...take('writing', (item) => ({ type: 'type', item, prompt: 'text' })),
    { type: 'exam-task', exam, skill: 'writing' },
    ...take('speaking', (item) => ({ type: 'speak', item, recall: true })),
    { type: 'exam-task', exam, skill: 'speaking' },
  ]
  return { steps, exam: { stage: exam.stage, skills } }
}

export const examResultId = (exam: Exam, skill: Skill, index: number) => `${exam.id}.${skill}.${index + 1}`

export function buildSession(units: Unit[], progress: Progress, today: Day, mode: SessionMode, rng: Rng, course: Course = { units, topic: [] }): Session {
  if (mode.kind === 'test') {
    const test = units.find((u) => u.id === mode.unitId)
    return { steps: test ? testSteps(test, rng) : [], test }
  }
  if (mode.kind === 'exam') {
    const exam = exams.find((e) => e.stage === mode.stage)
    return exam ? examSession(units, exam, rng) : { steps: [] }
  }
  if (mode.kind === 'scene') {
    const scene = units.flatMap(unitScenes).find((s) => s.id === mode.sceneId)
    return { steps: scene ? sceneSteps(scene) : [], scene }
  }

  const unitOf = (item: Item) => units.find((u) => u.id === item.unitId)!
  const levelOf = (item: Item) => progress.cards[item.id]?.level ?? 0
  const all = units.flatMap(unitItems)
  const known = all.filter((i) => progress.cards[i.id])
  const due = dueItems(units, progress, today)

  // Vor einer Klassenarbeit: ein Querschnitt durch ein Thema, unabhängig davon, was fällig ist.
  if (mode.kind === 'topic') {
    const words = shuffle(mode.lessons.flatMap((l) => l.words), rng).slice(0, 2 * PAIRS)
    const sentences = shuffle(mode.lessons.flatMap((l) => l.sentences), rng).slice(0, TEST_SENTENCES)
    return {
      steps: [
        ...wordSteps(words.filter((w) => levelOf(w) < FREE_LEVEL), known.filter((i) => i.kind === 'word'), rng),
        ...recallSteps(words.filter((w) => levelOf(w) >= FREE_LEVEL), levelOf),
        ...sentenceSteps(sentences, 0, levelOf, unitOf, rng),
      ],
    }
  }

  const { lesson: following, scene }: ReturnType<typeof nextUp> = mode.kind === 'daily' && due.length < BACKLOG ? nextUp(course.units, progress, today, course.topic) : {}
  const newWords = scene?.kind === 'reading' ? scene.words : []

  let lesson = following
  let reviews: Item[]
  if (mode.kind === 'lesson') {
    lesson = units.flatMap((u) => u.lessons).find((l) => l.id === mode.lessonId)
    reviews = []
  } else {
    const limit = lesson || newWords.length ? REVIEWS_WITH_LESSON : REVIEWS_ONLY
    const byDue = known.toSorted((a, b) => progress.cards[a.id]!.due.localeCompare(progress.cards[b.id]!.due))
    reviews = (due.length || lesson || newWords.length ? due : byDue).slice(0, limit)
  }

  const fresh = new Set([...(lesson ? lessonItems(lesson) : []), ...newWords].map((i) => i.id))
  reviews = reviews.filter((i) => !fresh.has(i.id))

  const dueSentences = reviews.filter((i) => i.kind === 'sentence')
  const knownWords = known.filter((i) => i.kind === 'word')
  const dueWords = reviews.filter((i) => i.kind === 'word')
  const steps: Step[] = [
    ...wordSteps(dueWords.filter((w) => levelOf(w) < FREE_LEVEL), knownWords, rng),
    ...recallSteps(dueWords.filter((w) => levelOf(w) >= FREE_LEVEL), levelOf),
    ...sentenceSteps(dueSentences, dueSentences[0] ? levelOf(dueSentences[0]) : 0, levelOf, unitOf, rng),
  ]

  if (lesson) {
    steps.push(
      ...introSteps(lesson.words),
      { type: 'discover', discovery: lesson.discovery },
      { type: 'explain', rule: lesson.rule },
      ...sentenceSteps(lesson.sentences, 0, levelOf, unitOf, rng, true),
    )
  }

  if (scene) steps.push(...sceneSteps(scene))

  return { steps, lesson, isNew: lesson && !progress.lessons[lesson.id], scene }
}
