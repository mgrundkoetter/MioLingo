import { figures, unitItems, units, type Unit } from '../content'
import { dayNumber, type Day } from '../core/dates'
import { examScores, type Skill } from '../core/exam'
import { CELLS, cellOwners, laidCells } from '../core/picture'
import type { Progress } from '../core/progress'
import { answered, firstTry, type Run } from '../core/run'
import type { Session } from '../core/session'
import { Lines } from './controls'
import { Figure } from './Figure'
import { Picture, PictureTitle } from './Picture'
import { Week } from './Stats'
import { language } from '../language'

/** `fresh` sind die Lektionen und Szenen, die gerade zum ersten Mal geschafft wurden. */
export type Result = { run: Run; session: Session; fresh: string[]; passed?: boolean }

type Props = { result: Result; progress: Progress; today: Day; onClose: () => void }

function reward(unit: Unit, progress: Progress, fresh: string[]) {
  const count = cellOwners(unit).filter((id) => fresh.includes(id)).length
  const open = CELLS - laidCells(unit, progress)
  if (open === 0) return 'Dein Bild ist fertig!'
  return `${count === 1 ? 'Eine neue Fliese' : `${count} neue Fliesen`}, noch ${open} bis zum fertigen Bild.`
}

const SKILLS: Record<Skill, { name: string; advice: string }> = {
  listening: { name: 'Hören', advice: 'Hör deine Geschichten im Hörmodus noch einmal und lies erst danach mit.' },
  writing: { name: 'Schreiben', advice: 'Wiederhole die Lektionen, aus denen deine Fehler stammen, und schreib ihre Sätze auf.' },
  speaking: { name: 'Sprechen', advice: 'Geh die Rollenspiele noch einmal durch und sprich deinen Teil laut.' },
}

/** Ergebnis je Bereich, Tipps für die schwachen und die Sätze, die wiederkommen. */
function ExamResult({ run, skills }: { run: Run; skills: Record<string, Skill> }) {
  const scores = examScores(skills, run.results)
  const weak = scores.filter((s) => !s.passed)
  const missed = units.flatMap(unitItems).filter((i) => run.results[i.id] === false)
  return (
    <>
      <section>
        <h2>Deine Bereiche</h2>
        <ul className="scores">
          {scores.map(({ skill, right, total }) => (
            <li key={skill}>
              <span className="strong">{SKILLS[skill].name}</span>
              <progress value={right} max={total} aria-hidden="true" />
              <span>
                {right} von {total}
              </span>
            </li>
          ))}
        </ul>
        {weak.map(({ skill }) => (
          <p key={skill}>{SKILLS[skill].advice}</p>
        ))}
      </section>
      {missed.length > 0 && (
        <section>
          <h2>Kommt bald wieder</h2>
          <Lines lines={missed.map(({ id, text, de }) => ({ audioId: id, text, de }))} />
        </section>
      )}
    </>
  )
}

function summary({ session, passed }: Result) {
  if (session.exam) return passed ? `Du hast den Test zu Stufe ${session.exam.stage} bestanden.` : 'Bestanden ist der Test, wenn in jedem Bereich mindestens 70 Prozent stimmen.'
  if (session.test) {
    return passed
      ? `Du kannst „${session.test.title}“ überspringen. Einzelne Wörter kommen in den nächsten Wochen zur Kontrolle wieder.`
      : `„${session.test.title}“ sitzt noch nicht ganz. Geh die Lektionen durch, vieles wird dir schnell wieder einfallen.`
  }
  if (session.lesson) return undefined
  if (session.scene?.kind === 'dialog') return `Du hast ein ganzes Gespräch auf ${language.language} geführt.`
  if (session.scene?.kind === 'roleplay') return 'Du hast deine Rolle im Gespräch selbst gesprochen.'
  if (session.scene?.kind === 'story') return `Du hast eine ganze Geschichte auf ${language.language} gehört.`
  if (session.scene?.kind === 'listening') return `Du hast ${language.language} wie im Alltag gehört und wiedergegeben.`
  if (session.scene?.kind === 'reading') return `Du hast einen Text auf ${language.language} gelesen und zehn neue Wörter kennengelernt.`
  if (session.scene?.kind === 'tell') return `Du hast frei auf ${language.language} erzählt.`
  return undefined
}

export function DoneView({ result, progress, today, onClose }: Props) {
  const { run, fresh, passed } = result
  const painted = units.filter((u) => cellOwners(u).some((id) => fresh.includes(id)))
  const text = summary(result)

  return (
    <main className="page finish">
      <section className="hero">
        <Figure who={figures[dayNumber(today) % figures.length]!.voice} className="fresh big" />
        <h1 className="display" lang={language.code}>
          {passed === false ? language.done.failed : language.done.passed}
        </h1>
        {text && <p>{text}</p>}
        {!result.session.exam && answered(run) > 0 && (
          <p>
            {firstTry(run)} von {answered(run)} Wörtern und Sätzen saßen beim ersten Versuch.
          </p>
        )}
      </section>
      <div className="sides">
        <div>
          {result.session.exam && <ExamResult run={run} skills={result.session.exam.skills} />}
          {painted.map((unit) => (
            <section key={unit.id}>
              <h2>{unit.title}</h2>
              <Picture unit={unit} progress={progress} fresh={fresh} />
              <p>{reward(unit, progress, fresh)}</p>
              <PictureTitle unit={unit} progress={progress} />
            </section>
          ))}
        </div>
        <div>
          <Week progress={progress} today={today} />
          <button className="btn primary bottom" onClick={onClose}>
            Fertig
          </button>
        </div>
      </div>
    </main>
  )
}
