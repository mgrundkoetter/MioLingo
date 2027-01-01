import { unitScenes, type Unit } from '../content'
import type { Progress } from './progress'

/** Jedes Bild besteht aus 6 x 4 Fliesen. */
export const COLUMNS = 6
export const CELLS = 24

/** Die ersten Fliesen gehören den Lektionen und Szenen, alle übrigen legt man mit Üben. */
const fixedTiles = (unit: Unit) => [...unit.lessons, ...unitScenes(unit)].map((part) => part.id)
export const practiceTiles = (unit: Unit) => CELLS - fixedTiles(unit).length
const practiceId = (unit: Unit, number: number) => `${unit.id}/practice-${number}`

/** Zu jeder Fliese, was sie legt. Der Siebenerschritt verteilt sie über die ganze Fläche. */
export function cellOwners(unit: Unit): string[] {
  const ids = [...fixedTiles(unit), ...Array.from({ length: practiceTiles(unit) }, (_, i) => practiceId(unit, i + 1))]
  const owners: string[] = []
  ids.forEach((id, i) => (owners[(i * 7) % CELLS] = id))
  return owners
}

const practised = (unit: Unit, progress: Progress) => Math.min(progress.practice?.[unit.id] ?? 0, practiceTiles(unit))

export function laidTiles(unit: Unit, progress: Progress): Set<string> {
  const practice = Array.from({ length: practised(unit, progress) }, (_, i) => practiceId(unit, i + 1))
  return new Set([...fixedTiles(unit).filter((id) => progress.lessons[id]), ...practice])
}

export const laidCells = (unit: Unit, progress: Progress) => laidTiles(unit, progress).size

/**
 * Üben legt eine Fliese in das Bild, aus dem das meiste drankam. Ist es dort schon genug,
 * bekommt sie das erste angefangene Bild, dem noch eine fehlt.
 */
export function layPractice(units: Unit[], progress: Progress, practisedIds: string[]): { progress: Progress; tile?: string } {
  const count = (unit: Unit) => practisedIds.filter((id) => id.startsWith(`${unit.id}.`) || id.startsWith(`${unit.id}/`)).length
  const [unit] = units
    .filter((u) => laidCells(u, progress) > 0 && practised(u, progress) < practiceTiles(u))
    .toSorted((a, b) => count(b) - count(a))
  if (!unit) return { progress }
  const number = practised(unit, progress) + 1
  return { progress: { ...progress, practice: { ...progress.practice, [unit.id]: number } }, tile: practiceId(unit, number) }
}

/** Lernstände ohne `practice` stammen aus der Zeit, als eine Lektion mehrere Fliesen legte. Ihre Bilder behalten alle. */
export function keepTiles(units: Unit[], progress: Progress): Progress {
  if (progress.practice) return progress
  const extra = (unit: Unit) => {
    const shared = CELLS - unitScenes(unit).length
    const byLessons = Array.from({ length: shared }, (_, i) => unit.lessons[Math.floor((i * unit.lessons.length) / shared)]!)
    return byLessons.filter((l) => progress.lessons[l.id]).length - unit.lessons.filter((l) => progress.lessons[l.id]).length
  }
  return { ...progress, practice: Object.fromEntries(units.map((u) => [u.id, extra(u)] as const).filter(([, n]) => n > 0)) }
}
