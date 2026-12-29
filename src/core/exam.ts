import type { Unit } from '../content'
import type { Progress } from './progress'

export type Skill = 'listening' | 'writing' | 'speaking'

/** Ordnet jedem erwarteten Ergebnis seinen Bereich zu. */
export type Skills = Record<string, Skill>

export type Score = { skill: Skill; right: number; total: number; passed: boolean }

/** So viel muss in jedem einzelnen Bereich stimmen. */
export const EXAM_RATE = 0.7

export const isExamOpen = (units: Unit[], stage: number, progress: Progress) =>
  units.filter((u) => u.stage === stage && !u.schoolOnly).every((u) => u.lessons.every((l) => progress.lessons[l.id]))

/** Übersprungenes zählt als falsch. */
export const examScores = (skills: Skills, results: Record<string, boolean>): Score[] =>
  (['listening', 'writing', 'speaking'] as const).map((skill) => {
    const ids = Object.keys(skills).filter((id) => skills[id] === skill)
    const right = ids.filter((id) => results[id]).length
    return { skill, right, total: ids.length, passed: right >= EXAM_RATE * ids.length }
  })
