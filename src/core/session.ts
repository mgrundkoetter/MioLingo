import { lessonItems, unitItems, type Item, type Lesson, type Unit } from '../content'
import { tokens } from './answer'
import type { Rule } from '../content/schema'
import type { Day } from './dates'
import type { Progress } from './progress'
import { shuffle, type Rng } from './random'
import { isDue } from './srs'

export type Step =
  | { type: 'intro'; items: Item[] }
  | { type: 'explain'; rule: Rule }
  | { type: 'pairs'; items: Item[]; graded: string[] }
  | { type: 'tiles'; item: Item; tiles: string[]; prompt: 'text' | 'audio' }
  | { type: 'gap'; item: Item; options: string[] }
  | { type: 'type'; item: Item }
  | { type: 'speak'; item: Item; recall: boolean }

export type SessionMode = { kind: 'daily' } | { kind: 'review' } | { kind: 'lesson'; lessonId: string }
export type Session = { steps: Step[]; lesson?: Lesson }

const REVIEWS_WITH_LESSON = 8
const REVIEWS_ONLY = 12
const PAIRS = 5

/** Ab diesem Rückstand gibt es erst wieder Neues, wenn aufgeholt ist. */
const BACKLOG = 40

const PRONOUNS = new Set(['io', 'tu', 'lui', 'lei', 'noi', 'voi', 'loro'])

export function dueItems(units: Unit[], progress: Progress, today: Day): Item[] {
  return units
    .flatMap(unitItems)
    .filter((item) => progress.cards[item.id] && isDue(progress.cards[item.id]!, today))
    .sort((a, b) => progress.cards[a.id]!.due.localeCompare(progress.cards[b.id]!.due))
}

export const nextLesson = (units: Unit[], progress: Progress): Lesson | undefined =>
  units.flatMap((u) => u.lessons).find((l) => !progress.lessons[l.id])

/** Kleinschreibung am Satzanfang, damit die Kachel nicht verrät, wo sie hingehört. */
function answerTiles(item: Item): string[] {
  const [first = '', ...rest] = tokens(item.it)
  const isName = tokens(item.de).includes(first)
  return [isName ? first : first.toLowerCase(), ...rest]
}

function tilesFor(item: Item, unit: Unit, rng: Rng): string[] {
  const answer = answerTiles(item)
  const taken = new Set([item.it, ...item.alt].flatMap(tokens).map((t) => t.toLowerCase()))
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
 */
function sentenceSteps(sentences: Item[], offset: number, levelOf: (i: Item) => number, unitOf: (i: Item) => Unit, rng: Rng): Step[] {
  const queue = sentences.concat(sentences).map((_, i) => ROTATION[(i + offset) % ROTATION.length]!)

  return sentences.map((item): Step => {
    const at = queue.findIndex((type) => type !== 'gap' || item.gap)
    const [type] = queue.splice(Math.max(at, 0), 1)
    const tiles = () => tilesFor(item, unitOf(item), rng)

    if (type === 'speak') return { type, item, recall: levelOf(item) >= 2 }
    if (type === 'gap' && item.gap) return { type, item, options: shuffle(item.gap, rng) }
    if (type === 'listen') return levelOf(item) < 2 ? { type: 'tiles', item, tiles: tiles(), prompt: 'audio' } : { type: 'type', item }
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
      if (!words.includes(word) && !group.some((g) => g.de === word.de || g.it === word.it)) group.push(word)
    }
    steps.push({ type: 'pairs', items: group, graded })
  }
  return steps
}

export function buildSession(units: Unit[], progress: Progress, today: Day, mode: SessionMode, rng: Rng): Session {
  const unitOf = (item: Item) => units.find((u) => u.id === item.unitId)!
  const levelOf = (item: Item) => progress.cards[item.id]?.level ?? 0
  const all = units.flatMap(unitItems)
  const known = all.filter((i) => progress.cards[i.id])
  const due = dueItems(units, progress, today)

  let lesson: Lesson | undefined
  let reviews: Item[]
  if (mode.kind === 'lesson') {
    lesson = units.flatMap((u) => u.lessons).find((l) => l.id === mode.lessonId)
    reviews = []
  } else {
    if (mode.kind === 'daily' && due.length < BACKLOG) lesson = nextLesson(units, progress)
    const limit = lesson ? REVIEWS_WITH_LESSON : REVIEWS_ONLY
    const byDue = known.toSorted((a, b) => progress.cards[a.id]!.due.localeCompare(progress.cards[b.id]!.due))
    reviews = (due.length || lesson ? due : byDue).slice(0, limit)
  }

  const inLesson = new Set(lesson ? lessonItems(lesson).map((i) => i.id) : [])
  reviews = reviews.filter((i) => !inLesson.has(i.id))

  const dueSentences = reviews.filter((i) => i.kind === 'sentence')
  const knownWords = known.filter((i) => i.kind === 'word')
  const steps: Step[] = [
    ...wordSteps(reviews.filter((i) => i.kind === 'word'), knownWords, rng),
    ...sentenceSteps(dueSentences, dueSentences[0] ? levelOf(dueSentences[0]) : 0, levelOf, unitOf, rng),
  ]

  if (lesson) {
    steps.push(
      { type: 'intro', items: lesson.words },
      { type: 'pairs', items: lesson.words, graded: lesson.words.map((w) => w.id) },
      { type: 'explain', rule: lesson.rule },
      ...sentenceSteps(lesson.sentences, 0, levelOf, unitOf, rng),
    )
  }

  return { steps, lesson }
}
