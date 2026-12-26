import { units, type Lesson } from '../content'
import type { Day } from '../core/dates'
import type { Progress } from '../core/progress'
import { answered, firstTry, type Run } from '../core/run'
import type { Session } from '../core/session'
import { LessonTile, Panel, Tile } from './Maiolica'
import { Week } from './Stats'

export type Result = { run: Run; session: Session; newLesson?: Lesson; passed?: boolean }

type Props = { result: Result; progress: Progress; today: Day; onClose: () => void }

function reward(lesson: Lesson, progress: Progress) {
  const unit = units.find((u) => u.id === lesson.unitId)!
  const open = unit.lessons.filter((l) => !progress.lessons[l.id]).length
  if (open === 0) return `„${unit.title}“ ist fertig bemalt.`
  return `Eine neue Fliese für „${unit.title}“. ${open === 1 ? 'Noch eine' : `Noch ${open}`}, dann ist das Bild fertig.`
}

function summary({ session, newLesson, passed }: Result, progress: Progress) {
  if (session.test) {
    return passed
      ? `Du kannst „${session.test.title}“ überspringen. Einzelne Wörter kommen in den nächsten Wochen zur Kontrolle wieder.`
      : `„${session.test.title}“ sitzt noch nicht ganz. Geh die Lektionen durch, vieles wird dir schnell wieder einfallen.`
  }
  if (newLesson) return reward(newLesson, progress)
  if (session.scene?.kind === 'dialog') return 'Du hast ein ganzes Gespräch auf Italienisch geführt.'
  if (session.scene?.kind === 'story') return 'Du hast eine ganze Geschichte auf Italienisch gehört.'
  if (session.scene?.kind === 'tell') return 'Du hast frei auf Italienisch erzählt.'
  return undefined
}

export function DoneView({ result, progress, today, onClose }: Props) {
  const { run, session, newLesson, passed } = result
  const unit = passed ? session.test : units.find((u) => u.id === newLesson?.unitId)
  const text = summary(result, progress)

  return (
    <main className="page finish">
      <section className="hero">
        {newLesson ? <LessonTile unitId={newLesson.unitId} number={newLesson.number} className="fresh big" /> : <Tile motif={0} className="fresh big" />}
        <h1 className="display" lang="it">
          {passed === false ? 'Quasi!' : 'Ben fatto!'}
        </h1>
        {text && <p>{text}</p>}
        {answered(run) > 0 && (
          <p>
            {firstTry(run)} von {answered(run)} Wörtern und Sätzen saßen beim ersten Versuch.
          </p>
        )}
      </section>
      {unit && (
        <div className="bleed">
          <Panel unit={unit} progress={progress} fresh={newLesson?.id} />
        </div>
      )}
      <Week progress={progress} today={today} />
      <button className="btn primary bottom" onClick={onClose}>
        Fertig
      </button>
    </main>
  )
}
