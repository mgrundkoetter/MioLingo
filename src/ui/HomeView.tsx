import { units, type Lesson } from '../content'
import { addDays, type Day } from '../core/dates'
import type { Progress } from '../core/progress'
import { dueItems, nextLesson, type SessionMode } from '../core/session'
import { needsInstall } from '../platform/install'
import { Stats, Week } from './Stats'

type Props = {
  progress: Progress
  today: Day
  onStart: (mode: SessionMode) => void
  onUpdate?: () => void
}

const unitTitle = (lesson: Lesson) => units.find((u) => u.id === lesson.unitId)!.title

function headline(progress: Progress, today: Day) {
  if (progress.days.includes(today)) return 'Für heute geschafft'
  if (!progress.days.length) return 'Ciao!'
  if (!progress.days.includes(addDays(today, -1))) return 'Schön, dass du wieder da bist'
  return 'Zeit für Italienisch'
}

export function HomeView({ progress, today, onStart, onUpdate }: Props) {
  const due = dueItems(units, progress, today).length
  const lesson = nextLesson(units, progress)
  const started = Object.keys(progress.cards).length > 0

  return (
    <main className="page">
      <header className="topbar">
        <span className="wordmark">MioLingo</span>
        <a href="#/einstellungen">Einstellungen</a>
      </header>

      {onUpdate && (
        <button className="btn" onClick={onUpdate}>
          Neue Version laden
        </button>
      )}

      <section className="card today">
        <h1>{headline(progress, today)}</h1>
        {lesson && (
          <div>
            <p className="strong">
              {unitTitle(lesson)}, Lektion {lesson.number}
            </p>
            <p lang="it">{lesson.words.map((w) => w.it).join(', ')}</p>
          </div>
        )}
        {started && <p>{due === 0 ? 'Keine Wiederholung fällig' : due === 1 ? '1 Wiederholung fällig' : `${due} Wiederholungen fällig`}</p>}
        <button className="btn primary" onClick={() => onStart({ kind: 'daily' })}>
          {progress.days.includes(today) ? 'Noch eine Sitzung' : 'Sitzung starten'}
        </button>
        {started && (
          <button className="btn" onClick={() => onStart({ kind: 'review' })}>
            Nur wiederholen
          </button>
        )}
      </section>

      {needsInstall() && (
        <section className="tile">
          <h2>Auf dem iPhone installieren</h2>
          <p>
            Tippe in Safari auf Teilen und dann auf „Zum Home-Bildschirm“. Mach das am besten vor der ersten Sitzung, denn die
            installierte App hat einen eigenen Lernstand.
          </p>
        </section>
      )}

      <Week progress={progress} today={today} />
      <Stats progress={progress} today={today} />

      <section>
        <h2>Einheiten</h2>
        <ul className="rows">
          {units.map((unit) => {
            const done = unit.lessons.filter((l) => progress.lessons[l.id]).length
            return (
              <li key={unit.id}>
                <a href={`#/einheit/${unit.id}`}>
                  <span className="strong">{unit.title}</span>
                  <span>{unit.subtitle}</span>
                  <span className="small">
                    {done} von {unit.lessons.length} Lektionen
                  </span>
                </a>
              </li>
            )
          })}
        </ul>
      </section>
    </main>
  )
}
