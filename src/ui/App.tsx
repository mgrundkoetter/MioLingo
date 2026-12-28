import { useEffect, useState } from 'react'
import { examAudio, exams, figures, unitAudio, unitItems, units } from '../content'
import { toDay } from '../core/dates'
import { examScores, isExamOpen } from '../core/exam'
import { finishSession, finishSprint, grade, PASS_RATE, passExam, skipUnits } from '../core/progress'
import { seeded } from '../core/random'
import { answered, firstTry, type Run } from '../core/run'
import { buildSession, unitsToKeep, type Session, type SessionMode } from '../core/session'
import { keepAudio, stopAudio, unlockAudio } from '../platform/audio'
import { keepStorage, loadProgress, saveProgress } from '../platform/storage'
import { DoneView, type Result } from './DoneView'
import { HomeView } from './HomeView'
import { ListenView } from './ListenView'
import { PlacementView } from './PlacementView'
import { SessionView } from './SessionView'
import { SprintView } from './SprintView'
import { SettingsView } from './SettingsView'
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

  const openExams = exams.filter((e) => isExamOpen(units, e.stage, progress))
  const kept = [...unitsToKeep(units, progress), ...openExams].map((part) => part.id).join()
  useEffect(() => {
    const ids = kept.split(',')
    const keep = () => {
      if (navigator.onLine && document.visibilityState === 'visible') {
        keepAudio([...figures.map((f) => f.audioId), ...units.filter((u) => ids.includes(u.id)).flatMap(unitAudio), ...exams.filter((e) => ids.includes(e.id)).flatMap(examAudio)]).catch(() => {})
      }
    }
    keep()
    window.addEventListener('online', keep)
    document.addEventListener('visibilitychange', keep)
    return () => {
      window.removeEventListener('online', keep)
      document.removeEventListener('visibilitychange', keep)
    }
  }, [kept])

  const finish = (run: Run, { lesson, isNew, scene, test, exam }: Session) => {
    const day = toDay(new Date())
    const passed = exam ? examScores(exam.skills, run.results).every((s) => s.passed) : test && firstTry(run) >= PASS_RATE * answered(run)
    const finished = [lesson, scene].flatMap((part) => part?.id ?? [])
    const fresh = (test && passed ? test.lessons.filter((l) => !progress.lessons[l.id]) : [isNew ? lesson : undefined, scene && !progress.lessons[scene.id] ? scene : undefined]).flatMap(
      (part) => part?.id ?? [],
    )
    setProgress((p) => {
      if (test && passed) return finishSession(skipUnits(p, [test], run.results, day), [], day)
      const done = finishSession(p, finished, day)
      return exam && passed ? passExam(done, exam.stage, day) : done
    })
    setSession(undefined)
    setResult({ run, session: { steps: [], lesson, scene, test, exam }, fresh, passed })
  }

  const start = (mode: SessionMode) => {
    unlockAudio()
    keepStorage()
    const next = buildSession(units, progress, toDay(new Date()), mode, seeded(Date.now()))
    if (next.steps.length) setSession(next)
  }

  const startPlacing = () => {
    unlockAudio()
    keepStorage()
    setPlacing(true)
  }

  const unit = units.find((u) => hash === `#/einheit/${u.id}`)
  const atHome = !session && !sprinting && !placing && !result && !unit && hash !== '#/einstellungen' && hash !== '#/hoeren'
  useUpdates(atHome)

  if (session) {
    return (
      <SessionView
        session={session}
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
        progress={progress}
        onPlace={(entry, results) => {
          setProgress((p) => skipUnits(p, units.slice(0, entry), results, toDay(new Date())))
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
  if (hash === '#/hoeren') return <ListenView progress={progress} />
  if (hash === '#/einstellungen') return <SettingsView progress={progress} today={today} onReplace={setProgress} onPlacement={startPlacing} />

  return (
    <HomeView
      progress={progress}
      today={today}
      onStart={start}
      onPlacement={startPlacing}
      onSprint={() => {
        unlockAudio()
        window.scrollTo(0, 0)
        setSprinting(true)
      }}
    />
  )
}
