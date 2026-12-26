import { units, type Lesson, type Unit } from '../content'
import { addDays, type Day } from '../core/dates'
import { CELLS, laidCells } from '../core/picture'
import type { Progress } from '../core/progress'
import { dueItems, heardScenes, nextLesson, type SessionMode } from '../core/session'
import { MIN_WORDS, SPRINT_SECONDS, sprintWords } from '../core/sprint'
import { streak } from '../core/streak'
import { needsInstall } from '../platform/install'
import { Frieze } from './Maiolica'
import { Picture } from './Picture'
import { Week, WordProgress } from './Stats'

type Props = {
  progress: Progress
  today: Day
  onStart: (mode: SessionMode) => void
  onSprint: () => void
}

const unitTitle = (lesson: Lesson) => units.find((u) => u.id === lesson.unitId)!.title

function greeting() {
  const hour = new Date().getHours()
  return hour >= 5 && hour < 17 ? 'Buongiorno!' : 'Buonasera!'
}

function message(progress: Progress, today: Day) {
  const days = streak(progress.days, today)
  if (progress.days.includes(today)) return 'Für heute geschafft.'
  if (!progress.days.length) return 'Mit jeder Lektion legst du neue Fliesen. So entstehen nach und nach Bilder aus Italien.'
  if (days >= 2 && progress.days.includes(addDays(today, -1))) return `Du bist seit ${days} Tagen dran. Heute wieder?`
  return 'Schön, dass du wieder da bist.'
}

function dueText(due: number) {
  if (due === 0) return 'Keine Wiederholung fällig'
  return due === 1 ? '1 Wiederholung fällig' : `${due} Wiederholungen fällig`
}

const STAGES = ['Stufe 1, Auffrischen', 'Stufe 2, Alltag', 'Stufe 3, Erzählen', 'Stufe 4, Vertiefen']

const Wall = ({ units, progress }: { units: Unit[]; progress: Progress }) => (
  <ul className="wall">
    {units.map((unit) => {
      const laid = laidCells(unit, progress)
      return (
        <li key={unit.id}>
          <a href={`#/einheit/${unit.id}`}>
            <Picture unit={unit} progress={progress} />
            <span>
              <span className="strong">{unit.title}</span>
              <span className="small">{laid === CELLS ? 'Fertig' : `${laid} von ${CELLS} Fliesen`}</span>
            </span>
          </a>
        </li>
      )
    })}
  </ul>
)

export function HomeView({ progress, today, onStart, onSprint }: Props) {
  const due = dueItems(units, progress, today).length
  const lesson = nextLesson(units, progress)
  const stage = units.find((u) => u.id === lesson?.unitId)?.stage ?? units.at(-1)!.stage
  const otherStages = [...new Set(units.map((u) => u.stage))].filter((s) => s !== stage)
  const started = Object.keys(progress.cards).length > 0

  return (
    <main className="page">
      <section className="hero">
        <header className="topbar">
          <span className="wordmark">MioLingo</span>
          <a className="icon" href="#/einstellungen" aria-label="Einstellungen">
            <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
              <path d="M4 7h9M19 7h1M4 17h1M11 17h9" />
              <circle cx="16" cy="7" r="3" />
              <circle cx="8" cy="17" r="3" />
            </svg>
          </a>
        </header>

        <div>
          <h1 className="display" lang="it">
            {greeting()}
          </h1>
          <p>{message(progress, today)}</p>
        </div>

        {lesson && (
          <div className="next">
            <Picture unit={units.find((u) => u.id === lesson.unitId)!} progress={progress} />
            <div>
              <p className="strong">
                {unitTitle(lesson)}, Lektion {lesson.number}
              </p>
              <p className="italian" lang="it">
                {lesson.words.map((w) => w.it).join(', ')}
              </p>
            </div>
          </div>
        )}

        <button className="btn lemon" onClick={() => onStart({ kind: 'daily' })}>
          {progress.days.includes(today) ? 'Noch eine Sitzung' : 'Sitzung starten'}
        </button>
        {started && (
          <div className="review">
            <span>{dueText(due)}</span>
            <button className="link" onClick={() => onStart({ kind: 'review' })}>
              Nur wiederholen
            </button>
          </div>
        )}
      </section>
      <Frieze />

      {needsInstall() && (
        <section className="note">
          <h2>Auf dem iPhone installieren</h2>
          <p>
            Tippe in Safari auf Teilen und dann auf „Zum Home-Bildschirm“. Mach das am besten vor der ersten Sitzung, denn die
            installierte App hat einen eigenen Lernstand.
          </p>
        </section>
      )}

      <Week progress={progress} today={today} />

      {sprintWords(units, progress).length >= MIN_WORDS && (
        <section className="note">
          <div className="caption">
            <h2>Paare-Sprint</h2>
            {progress.sprintBest && <span className="strong">Rekord {progress.sprintBest}</span>}
          </div>
          <p>Wie viele Wortpaare findest du in {SPRINT_SECONDS} Sekunden?</p>
          <button className="btn" onClick={onSprint}>
            Los geht’s
          </button>
        </section>
      )}

      {heardScenes(units, progress).length > 0 && (
        <section className="note">
          <h2>Hörmodus</h2>
          <p>Hör deine Geschichten und Dialoge am Stück, zum Beispiel beim Spazieren.</p>
          <a className="btn" href="#/hoeren">
            Zuhören
          </a>
        </section>
      )}

      {started && <WordProgress progress={progress} />}

      <section>
        <h2>Deine Bilder</h2>
        <p className="small">{STAGES[stage - 1]}</p>
        <Wall units={units.filter((u) => u.stage === stage)} progress={progress} />
        {otherStages.map((s) => (
          <details key={s}>
            <summary>{STAGES[s - 1]}</summary>
            <Wall units={units.filter((u) => u.stage === s)} progress={progress} />
          </details>
        ))}
      </section>
    </main>
  )
}
