import { useEffect, useState } from 'react'
import { useRegisterSW } from 'virtual:pwa-register/react'
import { units } from '../content'
import { toDay } from '../core/dates'
import { finishSession, grade } from '../core/progress'
import { seeded } from '../core/random'
import type { Run } from '../core/run'
import { buildSession, type Session, type SessionMode } from '../core/session'
import { stopAudio, unlockAudio } from '../platform/audio'
import { keepStorage, loadProgress, saveProgress } from '../platform/storage'
import { DoneView } from './DoneView'
import { HomeView } from './HomeView'
import { SessionView } from './SessionView'
import { SettingsView } from './SettingsView'
import { UnitView } from './UnitView'
import { useHash, useToday } from './hooks'

export function App() {
  const [progress, setProgress] = useState(loadProgress)
  const [session, setSession] = useState<Session>()
  const [result, setResult] = useState<Run>()
  const today = useToday()
  const hash = useHash()
  const { needRefresh, updateServiceWorker } = useRegisterSW()

  useEffect(() => saveProgress(progress), [progress])

  const start = (mode: SessionMode) => {
    unlockAudio()
    keepStorage()
    const next = buildSession(units, progress, toDay(new Date()), mode, seeded(Date.now()))
    if (next.steps.length) setSession(next)
  }

  if (session) {
    return (
      <SessionView
        session={session}
        onGrade={(id, correct) => setProgress((p) => grade(p, id, correct, toDay(new Date())))}
        onQuit={() => {
          stopAudio()
          setSession(undefined)
        }}
        onFinish={(run) => {
          setProgress((p) => finishSession(p, session.lesson?.id, toDay(new Date())))
          setSession(undefined)
          setResult(run)
        }}
      />
    )
  }

  if (result) {
    return <DoneView run={result} progress={progress} today={today} onClose={() => setResult(undefined)} />
  }

  const unit = units.find((u) => hash === `#/einheit/${u.id}`)
  if (unit) return <UnitView unit={unit} progress={progress} onStart={(lessonId) => start({ kind: 'lesson', lessonId })} />
  if (hash === '#/einstellungen') return <SettingsView progress={progress} today={today} onReplace={setProgress} />

  return (
    <HomeView
      progress={progress}
      today={today}
      onStart={start}
      onUpdate={needRefresh[0] ? () => void updateServiceWorker(true) : undefined}
    />
  )
}
