import { units, type Unit } from '../content'
import type { Day } from '../core/dates'
import { CELLS, cellOwners, laidCells } from '../core/picture'
import type { Progress } from '../core/progress'
import { answered, firstTry, type Run } from '../core/run'
import type { Session } from '../core/session'
import { Tile } from './Maiolica'
import { Picture, PictureTitle } from './Picture'
import { Week } from './Stats'

/** `fresh` sind die Lektionen und Szenen, die gerade zum ersten Mal geschafft wurden. */
export type Result = { run: Run; session: Session; fresh: string[]; passed?: boolean }

type Props = { result: Result; progress: Progress; today: Day; onClose: () => void }

function reward(unit: Unit, progress: Progress, fresh: string[]) {
  const count = cellOwners(unit).filter((id) => fresh.includes(id)).length
  const open = CELLS - laidCells(unit, progress)
  if (open === 0) return 'Dein Bild ist fertig!'
  return `${count === 1 ? 'Eine neue Fliese' : `${count} neue Fliesen`}, noch ${open} bis zum fertigen Bild.`
}

function summary({ session, passed }: Result) {
  if (session.test) {
    return passed
      ? `Du kannst „${session.test.title}“ überspringen. Einzelne Wörter kommen in den nächsten Wochen zur Kontrolle wieder.`
      : `„${session.test.title}“ sitzt noch nicht ganz. Geh die Lektionen durch, vieles wird dir schnell wieder einfallen.`
  }
  if (session.lesson) return undefined
  if (session.scene?.kind === 'dialog') return 'Du hast ein ganzes Gespräch auf Italienisch geführt.'
  if (session.scene?.kind === 'roleplay') return 'Du hast deine Rolle im Gespräch selbst gesprochen.'
  if (session.scene?.kind === 'story') return 'Du hast eine ganze Geschichte auf Italienisch gehört.'
  if (session.scene?.kind === 'listening') return 'Du hast Italienisch wie im Alltag gehört und wiedergegeben.'
  if (session.scene?.kind === 'tell') return 'Du hast frei auf Italienisch erzählt.'
  return undefined
}

export function DoneView({ result, progress, today, onClose }: Props) {
  const { run, fresh, passed } = result
  const painted = units.filter((u) => cellOwners(u).some((id) => fresh.includes(id)))
  const text = summary(result)

  return (
    <main className="page finish">
      <section className="hero">
        {!painted.length && <Tile motif={0} className="fresh big" />}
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
      {painted.map((unit) => (
        <section key={unit.id}>
          <h2>{unit.title}</h2>
          <Picture unit={unit} progress={progress} fresh={fresh} />
          <p>{reward(unit, progress, fresh)}</p>
          <PictureTitle unit={unit} progress={progress} />
        </section>
      ))}
      <Week progress={progress} today={today} />
      <button className="btn primary bottom" onClick={onClose}>
        Fertig
      </button>
    </main>
  )
}
