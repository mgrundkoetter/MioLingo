import { unitScenes, type Unit } from '../content'
import type { Progress } from './progress'

/** Jedes Bild besteht aus 6 x 4 Fliesen. */
export const COLUMNS = 6
export const CELLS = 24

/**
 * Zu jeder Fliese die Übung, die sie legt. Jede Szene legt eine, den Rest teilen sich die Lektionen,
 * so ist das Bild erst mit der letzten Übung fertig. Der Siebenerschritt verteilt sie über die ganze Fläche.
 */
export function cellOwners(unit: Unit): string[] {
  const scenes = unitScenes(unit)
  const byLessons = CELLS - scenes.length
  const perLesson = Math.ceil(byLessons / unit.lessons.length)
  const owners: string[] = []
  for (let i = 0; i < CELLS; i++) {
    owners[(i * 7) % CELLS] = i < byLessons ? unit.lessons[Math.floor(i / perLesson)]!.id : scenes[i - byLessons]!.id
  }
  return owners
}

export const laidCells = (unit: Unit, progress: Progress) => cellOwners(unit).filter((id) => progress.lessons[id]).length
