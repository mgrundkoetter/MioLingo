import type { Day } from '../core/dates'
import type { Progress } from '../core/progress'
import type { Run } from '../core/run'
import { Stats, Week } from './Stats'

type Props = { run: Run; progress: Progress; today: Day; onClose: () => void }

export function DoneView({ run, progress, today, onClose }: Props) {
  return (
    <main className="page">
      <header className="done">
        <h1 lang="it">Ben fatto!</h1>
        {run.answered > 0 && (
          <p>
            {run.firstTry} von {run.answered} Wörtern und Sätzen saßen beim ersten Versuch.
          </p>
        )}
      </header>
      <Week progress={progress} today={today} />
      <Stats progress={progress} today={today} />
      <button className="btn primary" onClick={onClose}>
        Fertig
      </button>
    </main>
  )
}
