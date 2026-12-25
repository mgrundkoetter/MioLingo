import type { Step } from './session'

/** Laufende Sitzung: falsch beantwortete Schritte wandern ans Ende. */
export type Run = { queue: Step[]; done: number; total: number; attempted: Set<string>; firstTry: number; answered: number }

export const startRun = (steps: Step[]): Run => ({
  queue: steps,
  done: 0,
  total: steps.length,
  attempted: new Set(),
  firstTry: 0,
  answered: 0,
})

export const stepItemIds = (step: Step): string[] => {
  if (step.type === 'intro' || step.type === 'explain') return []
  return step.type === 'pairs' ? step.graded : [step.item.id]
}

/** Ergebnisse zählen nur beim ersten Versuch eines Inhalts in der Sitzung. */
export function newResults(run: Run, results: Record<string, boolean>): [string, boolean][] {
  return Object.entries(results).filter(([id]) => !run.attempted.has(id))
}

export function advance(run: Run, results: Record<string, boolean>): Run {
  const [step, ...rest] = run.queue
  if (!step) return run
  const fresh = newResults(run, results)
  const repeat = step.type !== 'pairs' && Object.values(results).includes(false)
  return {
    ...run,
    queue: repeat ? [...rest, step] : rest,
    done: run.done + (repeat ? 0 : 1),
    attempted: new Set([...run.attempted, ...fresh.map(([id]) => id)]),
    firstTry: run.firstTry + fresh.filter(([, ok]) => ok).length,
    answered: run.answered + fresh.length,
  }
}
