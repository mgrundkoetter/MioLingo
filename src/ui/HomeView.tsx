import { useState } from 'react'
import { exams, figures, paths, units, type Lesson, type Part, type Unit } from '../content'
import { addDays, dayNumber, type Day } from '../core/dates'
import { CELLS, laidCells } from '../core/picture'
import { isExamOpen } from '../core/exam'
import { courseOf, pathOf, topicOf } from '../core/path'
import type { Progress } from '../core/progress'
import { dueItems, heardScenes, nextLesson, nextUp, trail, type SessionMode } from '../core/session'
import { MIN_WORDS, SPRINT_SECONDS, sprintWords, tierOf } from '../core/sprint'
import { streak } from '../core/streak'
import { needsInstall } from '../platform/install'
import { playAudio } from '../platform/audio'
import { hasLeaderboard } from '../platform/leaderboard'
import { Figure } from './Figure'
import { useClip } from './hooks'
import { Medal, toNextTier } from './Medal'
import { Icon, PlayIcon } from './Icon'
import { LanguageLink } from './LanguageLink'
import { Frieze, LessonTile } from './Tile'
import { Picture } from './Picture'
import { SCENE_NAMES } from './sceneNames'
import { Week, WordProgress } from './Stats'
import { language } from '../language'
import { appVersion, reportUrl } from './report'

type Props = {
  progress: Progress
  today: Day
  onStart: (mode: SessionMode) => void
  onPlacement: () => void
  onSchool: () => void
  onSprint: () => void
}

function greeting() {
  const hour = new Date().getHours()
  return hour >= 5 && hour < 17 ? language.greeting.day : language.greeting.evening
}

function message(progress: Progress, today: Day) {
  const days = streak(progress.days, today)
  if (progress.days.includes(today)) return 'Für heute geschafft.'
  if (!progress.days.length) return language.promise
  if (days >= 2 && progress.days.includes(addDays(today, -1))) return `Du bist seit ${days} Tagen dran. Heute wieder?`
  return 'Schön, dass du wieder da bist.'
}

/** Jeden Tag grüßt eine andere Figur. Ein Tipp, und sie stellt sich vor. */
function Welcome({ progress, today }: { progress: Progress; today: Day }) {
  const figure = figures[dayNumber(today) % figures.length]!
  const [introduced, setIntroduced] = useState(false)
  const talking = useClip(figure.audioId)
  const introduce = () => {
    setIntroduced(true)
    void playAudio(figure.audioId)
  }

  return (
    <div className="told">
      <div>
        <h1 className="display" lang={language.code}>
          {greeting()}
        </h1>
        {introduced ? (
          <p className="introduction" aria-live="polite">
            <span className="foreign" lang={language.code}>
              {figure.text}
            </span>
            <span className="small">{figure.de}</span>
          </p>
        ) : (
          <p>{message(progress, today)}</p>
        )}
      </div>
      <button className="face" onClick={introduce} aria-label={`${figure.name} anhören`}>
        <Figure who={figure.voice} talking={talking} />
      </button>
    </div>
  )
}

function dueText(due: number) {
  if (due === 0) return 'Keine Wiederholung fällig'
  return due === 1 ? '1 Wiederholung fällig' : `${due} Wiederholungen fällig`
}

/** Jede Lektion ist eine Station, geschaffte sind bemalt. */
function Trail({ lessons, title, progress }: { lessons: Lesson[]; title: string; progress: Progress }) {
  const current = lessons.find((l) => !progress.lessons[l.id])
  return (
    <div className="trail">
      <p className="small">{title}</p>
      <ol>
        {lessons.map((lesson, i) => {
          const done = !!progress.lessons[lesson.id]
          return (
            <li key={lesson.id} className={done ? 'done' : undefined} aria-current={lesson === current ? 'step' : undefined} aria-label={`Station ${i + 1}${done ? ', geschafft' : ''}`}>
              <LessonTile unitId={lesson.unitId} number={lesson.number} painted={done} />
            </li>
          )
        })}
      </ol>
    </div>
  )
}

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

const germanDay = (day: Day) => day.split('-').reverse().join('.')

type StageProps = { stage: number; progress: Progress; onStart: Props['onStart'] }

function ExamNote({ stage, progress, onStart }: StageProps) {
  const open = isExamOpen(units, stage, progress)
  const passed = progress.exams?.[stage]
  if (!exams.some((e) => e.stage === stage)) return null
  const text = passed
    ? `Geschafft am ${germanDay(passed)}. Du kannst ihn jederzeit wiederholen.`
    : open
      ? 'Du hast alle Lektionen dieser Stufe geschafft. Zeig in etwa zehn Minuten, was sitzt: hören, schreiben und sprechen.'
      : 'Öffnet, wenn du alle Lektionen dieser Stufe geschafft hast.'
  return (
    <section className="note">
      <div className="caption">
        <h2>Test zu Stufe {stage}</h2>
        {passed && <span className="strong">Bestanden</span>}
      </div>
      <p>{text}</p>
      {open && (
        <button className="btn" onClick={() => onStart({ kind: 'exam', stage })}>
          {passed ? 'Wiederholen' : 'Test starten'}
        </button>
      )}
    </section>
  )
}

/** Ein offener Test steht weiter oben auf der Seite, damit man ihn findet. */
const isExamDue = (stage: number, progress: Progress) => exams.some((e) => e.stage === stage) && isExamOpen(units, stage, progress) && !progress.exams?.[stage]

type SectionProps = Omit<StageProps, 'stage'> & { part: Part }

const PartWall = ({ part: { units, stage }, progress, onStart }: SectionProps) => (
  <div className="stage">
    <Wall units={units} progress={progress} />
    {stage && !isExamDue(stage, progress) && <ExamNote stage={stage} progress={progress} onStart={onStart} />}
  </div>
)

export function HomeView({ progress, today, onStart, onPlacement, onSchool, onSprint }: Props) {
  const due = dueItems(units, progress, today).length
  const path = pathOf(paths, progress)
  const course = courseOf(path, progress)
  const topic = topicOf(path, progress)
  const { lesson, scene } = nextUp(course.units, progress, today, course.topic)
  const next = lesson ?? scene
  const nextUnit = units.find((u) => u.id === next?.unitId)
  const nextId = nextLesson(course.units, progress, course.topic)?.unitId
  const stations = trail(course, progress)
  const trailTitle = topic && stations === course.topic ? topic.title : `Einheit ${path.units.findIndex((u) => u.id === nextId) + 1} von ${path.units.length}`
  const part = path.parts.find((p) => p.units.some((u) => u.id === nextId)) ?? path.parts.at(-1)!
  const examDue = path.parts.find((p) => p.stage && isExamDue(p.stage, progress))?.stage
  const started = Object.keys(progress.cards).length > 0
  const isNew = !started && !Object.keys(progress.lessons).length

  return (
    <main className="page">
      <section className="hero">
        <header className="topbar">
          <span className="wordmark">{language.name}</span>
          <div className="icons">
            <LanguageLink />
            <a className="icon" href="#/einstellungen" aria-label="Einstellungen">
              <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                <path d="M4 7h9M19 7h1M4 17h1M11 17h9" />
                <circle cx="16" cy="7" r="3" />
                <circle cx="8" cy="17" r="3" />
              </svg>
            </a>
          </div>
        </header>

        <Welcome progress={progress} today={today} />

        {next && nextUnit && (
          <div className="next">
            <Picture unit={nextUnit} progress={progress} />
            <div>
              <p className="strong">
                {nextUnit.title}, {'kind' in next ? SCENE_NAMES[next.kind] : `Lektion ${next.number}`}
              </p>
              {'words' in next ? (
                <p className="foreign" lang={language.code}>
                  {next.words
                    .slice(0, 5)
                    .map((w) => w.text)
                    .join(', ')}
                </p>
              ) : (
                <p>{next.title}</p>
              )}
            </div>
          </div>
        )}

        {stations.length > 0 && <Trail lessons={stations} title={trailTitle} progress={progress} />}

        <div className="start">
          {(next || !started) && (
            <button className="btn accent" onClick={() => onStart({ kind: 'daily' })}>
              <PlayIcon />
              {started ? 'Weiter' : 'Sitzung starten'}
            </button>
          )}
          {started && (
            <button className={next ? 'btn' : 'btn accent'} onClick={() => onStart({ kind: 'review' })}>
              Üben
            </button>
          )}
          {started && <p className="small">{dueText(due)}</p>}
        </div>
      </section>
      <Frieze />

      <div className="sides gallery">
        <div>
          {needsInstall() && (
            <section className="note">
              <h2>Als App installieren</h2>
              <p>
                Tippe in Safari auf Teilen und dann auf „Zum Home-Bildschirm“. Mach das am besten vor der ersten Sitzung, denn die
                installierte App hat einen eigenen Lernstand.
              </p>
            </section>
          )}

          {path.id === 'school' && (
            <section className="note">
              <h2>Im Unterricht</h2>
              <p>
                {topic ? (
                  <>
                    Ihr macht gerade <span className="strong">{topic.title}</span>. Das kommt in deinen Sitzungen zuerst dran.
                  </>
                ) : (
                  `Was macht ihr gerade in ${language.language}? Wähl das Thema, dann kommt es in deinen Sitzungen zuerst dran.`
                )}
              </p>
              <a className="btn" href="#/themen">
                {topic ? 'Thema wechseln' : 'Thema wählen'}
              </a>
            </section>
          )}

          {isNew && path.id === 'travel' && paths.some((p) => p.id === 'school') && (
            <section className="note">
              <h2>Lernst du für die Schule?</h2>
              <p>Der Schulpfad folgt dem Lehrplan bis Klasse 10. Du wählst, was ihr gerade macht, und übst genau das.</p>
              <button className="btn" onClick={onSchool}>
                Für die Schule lernen
              </button>
            </section>
          )}

          {isNew && path.id === 'travel' && (
            <section className="note">
              <h2>Hast du schon {language.language} gelernt?</h2>
              <p>Ein Test von etwa fünf Minuten sucht die passende Einheit für dich. Wenn nicht, starte oben einfach deine erste Sitzung.</p>
              <button className="btn" onClick={onPlacement}>
                Ja, einstufen
              </button>
            </section>
          )}

          <Week progress={progress} today={today}>
            {hasLeaderboard && (
              <a className="btn" href="#/rangliste">
                <Icon name="trophy" />
                Rangliste
              </a>
            )}
          </Week>

          {examDue && <ExamNote stage={examDue} progress={progress} onStart={onStart} />}

          {sprintWords(units, progress).length >= MIN_WORDS && (
            <section className="note">
              <div className="caption">
                <h2>Paare-Sprint</h2>
                {progress.sprintBest && <span className="strong">Rekord {progress.sprintBest}</span>}
              </div>
              {progress.sprintBest ? (
                <div className="rank">
                  <Medal tier={tierOf(progress.sprintBest)} />
                  <p>
                    {tierOf(progress.sprintBest) && <span className="strong">{tierOf(progress.sprintBest)!.name}</span>}
                    <span>{toNextTier(progress.sprintBest)}</span>
                  </p>
                </div>
              ) : (
                <p>Wie viele Wortpaare findest du in {SPRINT_SECONDS} Sekunden?</p>
              )}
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
        </div>
        <div>
          <section>
            <h2>Deine Bilder</h2>
            <p className="small">{part.title}</p>
            <PartWall part={part} progress={progress} onStart={onStart} />
            {path.parts
              .filter((p) => p !== part)
              .map((p) => (
                <details key={p.title}>
                  <summary>{p.title}</summary>
                  <PartWall part={p} progress={progress} onStart={onStart} />
                </details>
              ))}
          </section>
        </div>
      </div>

      <footer className="about small">
        <span>{appVersion}</span>
        <a className="link" href={reportUrl} target="_blank" rel="noreferrer">
          Fehler melden
        </a>
      </footer>
    </main>
  )
}
