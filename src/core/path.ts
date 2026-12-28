import type { Lesson, Path, Unit } from '../content'
import type { Progress } from './progress'

/** Was als Nächstes drankommt: zuerst das gewählte Thema, danach die Einheiten in dieser Reihenfolge. */
export type Course = { units: Unit[]; topic: Lesson[] }

export const pathOf = (paths: Path[], progress: Progress): Path => paths.find((p) => p.id === progress.path) ?? paths[0]!

export const topicOf = (path: Path, progress: Progress) => [...path.topics.grammar, ...path.topics.themes].find((t) => t.id === progress.topic)

/** Nach dem Thema geht es dort weiter, wo der Unterricht steht. Offenes von früher kommt zum Schluss. */
export function courseOf(path: Path, progress: Progress): Course {
  const topic = topicOf(path, progress)?.lessons ?? []
  const at = Math.max(0, path.units.findLastIndex((u) => topic.some((l) => l.unitId === u.id)))
  return { units: [...path.units.slice(at), ...path.units.slice(0, at)], topic }
}

export const choosePath = (progress: Progress, path: Path['id']): Progress => ({ ...progress, path, topic: undefined })

export const chooseTopic = (progress: Progress, topic?: string): Progress => ({ ...progress, topic })
