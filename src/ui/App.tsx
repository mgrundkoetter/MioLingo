import { useEffect, useState } from 'react'
import { paths, unitItems, units } from '../content'
import { toDay } from '../core/dates'
import { examScores } from '../core/exam'
import { layPractice } from '../core/picture'
import { choosePath, chooseTopic, courseOf, pathOf } from '../core/path'
import { finishSession, finishSprint, grade, PASS_RATE, passExam, skipUnits } from '../core/progress'
import { seeded } from '../core/random'
import { answered, firstTry, type Run } from '../core/run'
import { buildSession, type Session, type SessionMode } from '../core/session'
import { keepAudio, stopAudio, unlockAudio } from '../platform/audio'
import { hasLeaderboard, sendResults, sendWeek } from '../platform/leaderboard'
import { keepStorage, loadProgress, saveProgress } from '../platform/storage'
import { DoneView, type Result } from './DoneView'
import { HomeView } from './HomeView'
import { ListenView } from './ListenView'
import { PlacementView } from './PlacementView'
import { SessionView } from './SessionView'
import { SprintView } from './SprintView'
import { LanguagesView } from './LanguagesView'
import { LeaderboardView } from './LeaderboardView'
import { SettingsView } from './SettingsView'
import { TopicsView } from './TopicsView'
import { UnitView } from './UnitView'
import { useHash, useToday, useUpdates } from './hooks'

const itemIds = new Set(units.flatMap(unitItems).map((i) => i.id))

export function App() {
  const [progress, setProgress] = useState(loadProgress)
  const [session, setSession] = useState<Session>()
  const [result, setResult] = useState<Result>()
  const [sprinting, setSprinting] = useState(false)
  const [placing, setPlacing] = useState(false)
  const today = useToday()
  const hash = useHash()

  useEffect(() => saveProgress(progress), [progress])

  const path = pathOf(paths, progress)
  useEffect(() => {
    const keep = () => {
      if (navigator.onLine && document.visibilityState === 'visible') keepAudio().catch(() => {})
    }
    keep()
    window.addEventListener('online', keep)
    document.addEventListener('visibilitychange', keep)
    return () => {
      window.removeEventListener('online', keep)
      document.removeEventListener('visibilitychange', keep)
    }
  }, [])

  useEffect(() => {
    const send = () => void sendResults().catch(() => {})
    send()
    window.addEventListener('online', send)
    return () => window.removeEventListener('online', send)
  }, [])

  // Während einer Sitzung ändert sich der Stand mit jeder Antwort. Gemeldet wird er erst danach.
  const inSession = !!session
  useEffect(() => {
    if (inSession) return
    const send = () => void sendWeek().catch(() => {})
    send()
    window.addEventListener('online', send)
    return () => window.removeEventListener('online', send)
  }, [inSession, progress, today])

  const finish = (run: Run, { lesson, isNew, scene, test, exam }: Session) => {
    const day = toDay(new Date())
    const passed = exam ? examScores(exam.skills, run.results).every((s) => s.passed) : test && firstTry(run) >= PASS_RATE * answered(run)
    const finished = [lesson, scene].flatMap((part) => part?.id ?? [])
    const fresh = (test && passed ? test.lessons.filter((l) => !progress.lessons[l.id]) : [isNew ? lesson : undefined, scene && !progress.lessons[scene.id] ? scene : undefined]).flatMap(
      (part) => part?.id ?? [],
    )

    // Was nichts Neues bringt, zählt als Üben. Tests legen keine Fliese dafür.
    const practised = test || exam || fresh.length ? undefined : [...finished, ...Object.keys(run.results)]
    const pictures = [...path.units, ...units.filter((u) => !path.units.includes(u))]
    const { tile } = practised ? layPractice(pictures, progress, practised) : {}

    setProgress((p) => {
      if (test && passed) return finishSession(skipUnits(p, [test], run.results, day), [], day)
      const done = finishSession(practised ? layPractice(pictures, p, practised).progress : p, finished, day)
      return exam && passed ? passExam(done, exam.stage, day) : done
    })
    setSession(undefined)
    setResult({ run, session: { steps: [], lesson, scene, test, exam }, fresh: tile ? [tile] : fresh, passed })
  }

  const start = (mode: SessionMode) => {
    unlockAudio()
    keepStorage()
    const next = buildSession(units, progress, toDay(new Date()), mode, seeded(Date.now()), courseOf(path, progress))
    if (next.steps.length) setSession(next)
  }

  const startPlacing = () => {
    unlockAudio()
    keepStorage()
    setPlacing(true)
  }

  const unit = units.find((u) => hash === `#/einheit/${u.id}`)
  const atHome = !session && !sprinting && !placing && !result && !unit && !hash.startsWith('#/einstellungen') && hash !== '#/sprachen' && hash !== '#/hoeren' && hash !== '#/themen' && hash !== '#/rangliste'
  useUpdates(atHome)

  if (session) {
    return (
      <SessionView
        session={session}
        strict={path.id === 'school'}
        onGrade={(id, correct) => !session.test && itemIds.has(id) && setProgress((p) => grade(p, id, correct, toDay(new Date())))}
        onExercisesDone={() => setProgress((p) => finishSession(p, session.lesson ? [session.lesson.id] : [], toDay(new Date())))}
        onQuit={() => {
          stopAudio()
          setSession(undefined)
        }}
        onFinish={(run) => finish(run, session)}
      />
    )
  }

  if (sprinting) {
    return (
      <SprintView
        progress={progress}
        onFinish={(solved) => setProgress((p) => finishSprint(p, solved))}
        onClose={() => {
          stopAudio()
          setSprinting(false)
        }}
      />
    )
  }

  if (placing) {
    const close = () => {
      stopAudio()
      setPlacing(false)
      location.hash = '#/'
    }
    return (
      <PlacementView
        units={path.units}
        strict={path.id === 'school'}
        progress={progress}
        onPlace={(entry, results) => {
          setProgress((p) => skipUnits(p, path.units.slice(0, entry), results, toDay(new Date())))
          close()
        }}
        onClose={close}
      />
    )
  }

  if (result) {
    return <DoneView result={result} progress={progress} today={today} onClose={() => setResult(undefined)} />
  }

  if (unit) return <UnitView unit={unit} progress={progress} onStart={start} />
  if (hash === '#/sprachen') return <LanguagesView />
  if (hash === '#/hoeren') return <ListenView progress={progress} />
  if (hash === '#/rangliste' && hasLeaderboard) return <LeaderboardView progress={progress} />
  if (hash === '#/themen') {
    return (
      <TopicsView
        path={path}
        progress={progress}
        onStart={start}
        onChoose={(topic) => {
          setProgress((p) => chooseTopic(p, topic))
          location.hash = '#/'
        }}
      />
    )
  }
  if (hash.startsWith('#/einstellungen')) return <SettingsView progress={progress} today={today} onReplace={setProgress} onPlacement={startPlacing} onPath={(id) => setProgress((p) => choosePath(p, id))} />

  return (
    <HomeView
      progress={progress}
      today={today}
      onStart={start}
      onPlacement={startPlacing}
      onSchool={() => {
        setProgress((p) => choosePath(p, 'school'))
        location.hash = '#/themen'
      }}
      onSprint={() => {
        unlockAudio()
        window.scrollTo(0, 0)
        setSprinting(true)
      }}
    />
  )
}
