import { unitScenes, type Unit } from '../content'
import type { Progress } from './progress'

/** Jedes Bild besteht aus 6 x 4 Fliesen. */
export const COLUMNS = 6
export const CELLS = 24

/** Fliesen je Lektion. Den Rest teilen sich Dialog, Geschichte und Sprechaufgabe, das Hörstück legt keine. */
const PER_LESSON = 4

/** Zu jeder Fliese die Übung, die sie legt. Der Siebenerschritt verteilt sie über die ganze Fläche. */
export function cellOwners(unit: Unit): string[] {
  const scenes = unitScenes(unit).filter((s) => s.kind !== 'listening')
  const owners: string[] = []
  for (let i = 0; i < CELLS; i++) {
    const lesson = unit.lessons[Math.floor(i / PER_LESSON)]
    owners[(i * 7) % CELLS] = lesson?.id ?? scenes[i % scenes.length]!.id
  }
  return owners
}

export const laidCells = (unit: Unit, progress: Progress) => cellOwners(unit).filter((id) => progress.lessons[id]).length
