import { units, type Lesson } from '../content'
import type { Day } from '../core/dates'
import type { Progress } from '../core/progress'
import type { Run } from '../core/run'
import { LessonTile, Panel, Tile } from './Maiolica'
import { Week } from './Stats'

export type Result = { run: Run; newLesson?: Lesson }

type Props = { result: Result; progress: Progress; today: Day; onClose: () => void }

function reward(lesson: Lesson, progress: Progress) {
  const unit = units.find((u) => u.id === lesson.unitId)!
  const open = unit.lessons.filter((l) => !progress.lessons[l.id]).length
  if (open === 0) return `„${unit.title}“ ist fertig bemalt.`
  return `Eine neue Fliese für „${unit.title}“. ${open === 1 ? 'Noch eine' : `Noch ${open}`}, dann ist das Bild fertig.`
}

export function DoneView({ result: { run, newLesson }, progress, today, onClose }: Props) {
  const unit = newLesson && units.find((u) => u.id === newLesson.unitId)

  return (
    <main className="page finish">
      <section className="hero">
        {newLesson ? <LessonTile unitId={newLesson.unitId} number={newLesson.number} className="fresh big" /> : <Tile motif={0} className="fresh big" />}
        <h1 className="display" lang="it">
          Ben fatto!
        </h1>
        {newLesson && <p>{reward(newLesson, progress)}</p>}
        {run.answered > 0 && (
          <p>
            {run.firstTry} von {run.answered} Wörtern und Sätzen saßen beim ersten Versuch.
          </p>
        )}
      </section>
      {unit && (
        <div className="bleed">
          <Panel unit={unit} progress={progress} fresh={newLesson.id} />
        </div>
      )}
      <Week progress={progress} today={today} />
      <button className="btn primary bottom" onClick={onClose}>
        Fertig
      </button>
    </main>
  )
}
