import { examAudio, sceneLines } from '../content'
import { isScene, type Step } from './session'

/** Laufende Sitzung: falsch beantwortete Schritte kommen am Ende wieder, aber vor einem Dialog. Im Test nicht. */
export type Run = { queue: Step[]; done: number; total: number; repeat: boolean; results: Record<string, boolean> }

export const startRun = (steps: Step[], repeat = true): Run => ({ queue: steps, done: 0, total: steps.length, repeat, results: {} })

export const answered = (run: Run) => Object.keys(run.results).length
export const firstTry = (run: Run) => Object.values(run.results).filter(Boolean).length

export function stepAudio(step: Step): string[] {
  switch (step.type) {
    case 'explain':
      return []
    case 'discover':
      return step.discovery.items.map((i) => i.id)
    case 'intro':
    case 'pairs':
      return step.items.map((i) => i.id)
    case 'dialog':
    case 'roleplay':
    case 'story':
    case 'listening':
    case 'reading':
    case 'tell':
      return sceneLines(step.scene).map((l) => l.audioId)
    case 'exam-listening':
      return examAudio(step.exam)
    case 'exam-task':
      return []
    default:
      return [step.item.id]
  }
}

/** Ergebnisse zählen nur beim ersten Versuch eines Inhalts in der Sitzung. */
export function newResults(run: Run, results: Record<string, boolean>): [string, boolean][] {
  return Object.entries(results).filter(([id]) => !(id in run.results))
}

export function advance(run: Run, results: Record<string, boolean>): Run {
  const [step, ...rest] = run.queue
  if (!step) return run
  const again = run.repeat && step.type !== 'pairs' && Object.values(results).includes(false)
  const scenes = rest.filter(isScene)
  const exercises = rest.filter((s) => !isScene(s))
  return {
    ...run,
    queue: again ? [...exercises, step, ...scenes] : rest,
    done: run.done + (again ? 0 : 1),
    results: { ...results, ...run.results },
  }
}
