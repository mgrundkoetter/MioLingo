import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { useRegisterSW } from 'virtual:pwa-register/react'
import { apps, type AppInfo } from '../apps'
import type { Line } from '../content'
import { toDay } from '../core/dates'
import { language } from '../language'
import { loadedLanguages } from '../platform/languages'
import { currentClip, playSequence, stopAudio, watchClip } from '../platform/audio'
import { startRecording, type Recording } from '../platform/recorder'

/** Der heutige Tag, auch wenn die App über Nacht offen bleibt. */
export function useToday() {
  const [today, setToday] = useState(() => toDay(new Date()))
  useEffect(() => {
    const update = () => setToday(toDay(new Date()))
    document.addEventListener('visibilitychange', update)
    return () => document.removeEventListener('visibilitychange', update)
  }, [])
  return today
}

function watchHash(changed: () => void) {
  const update = () => {
    changed()
    window.scrollTo(0, 0)
  }
  window.addEventListener('hashchange', update)
  return () => window.removeEventListener('hashchange', update)
}

export const useHash = () => useSyncExternalStore(watchHash, () => window.location.hash)

/**
 * Sucht bei jedem Öffnen nach einer neuen Version und lädt sie, sobald `idle` gilt.
 * iOS hält die App im Hintergrund offen, von allein prüft sie dann nicht.
 * Die neue Version kann auch erst nach dem Start einer Übung oder aus einem anderen Tab übernehmen, auch dann wartet das Neuladen.
 */
export function useUpdates(idle: boolean) {
  const [replaced, setReplaced] = useState(false)
  const [registration, setRegistration] = useState<ServiceWorkerRegistration>()
  const {
    needRefresh: [ready],
    updateServiceWorker,
  } = useRegisterSW({ onRegisteredSW: (_, r) => setRegistration(r), onNeedReload: () => setReplaced(true) })

  useEffect(() => {
    const check = () => {
      if (document.visibilityState === 'visible') registration?.update().catch(() => {})
    }
    document.addEventListener('visibilitychange', check)
    return () => document.removeEventListener('visibilitychange', check)
  }, [registration])

  useEffect(() => {
    if (ready && idle) void updateServiceWorker(true)
  }, [ready, idle, updateServiceWorker])

  useEffect(() => {
    if (replaced && idle) window.location.reload()
  }, [replaced, idle])
}

/** Sprachen auf dem Gerät. Die geöffnete zählt immer dazu, auch wenn ihr Service Worker noch nicht bereit ist. */
export function useLoadedLanguages(): [AppInfo[], () => Promise<void>] {
  const [loaded, setLoaded] = useState<AppInfo[]>([])
  const refresh = useCallback(() => loadedLanguages().then(setLoaded), [])
  useEffect(() => void refresh(), [refresh])
  return [apps.filter((app) => app.code === language.code || loaded.includes(app)), refresh]
}

/** Gilt, solange dieser Clip zu hören ist. */
export const useClip = (audioId?: string) => useSyncExternalStore(watchClip, () => audioId !== undefined && currentClip() === audioId)

/** Sperrt kurz nach einem Wechsel, damit ein Doppeltipp nicht den nächsten Knopf trifft. */
export function useTapGuard(key: unknown) {
  const [settled, setSettled] = useState(key)
  useEffect(() => {
    const timer = setTimeout(() => setSettled(key), 400)
    return () => clearTimeout(timer)
  }, [key])
  return settled !== key
}

const explain = (error: unknown) =>
  error instanceof DOMException && error.name === 'NotAllowedError'
    ? 'Das Mikrofon ist nicht freigegeben. Du kannst auch ohne Aufnahme sprechen.'
    : 'Die Aufnahme hat nicht geklappt.'

/** Eine Aufnahme zur Zeit. Sie bleibt im Speicher und verfällt mit dem Schritt. */
export function useRecorder(onRecorded: (url: string) => void) {
  const [state, setState] = useState<'idle' | 'starting' | 'recording' | 'stopping'>('idle')
  const [url, setUrl] = useState<string>()
  const [error, setError] = useState<string>()
  const active = useRef<Recording>(undefined)
  const mounted = useRef(true)

  useEffect(() => {
    mounted.current = true
    return () => {
      mounted.current = false
      active.current?.cancel()
      active.current = undefined
    }
  }, [])
  useEffect(() => () => void (url && URL.revokeObjectURL(url)), [url])

  const toggle = async () => {
    setError(undefined)
    try {
      if (active.current) {
        const recording = active.current
        active.current = undefined
        setState('stopping')
        const recorded = await recording.stop()
        if (!mounted.current) return URL.revokeObjectURL(recorded)
        setUrl(recorded)
        setState('idle')
        onRecorded(recorded)
      } else {
        stopAudio()
        setState('starting')
        const recording = await startRecording()
        if (!mounted.current) return recording.cancel()
        active.current = recording
        setState('recording')
      }
    } catch (e) {
      setState('idle')
      setError(explain(e))
    }
  }

  return { state, url, error, toggle }
}

/** Spielt Zeilen am Stück ab. `line` ist die laufende, `heard` gilt nach dem ersten vollständigen Hören. */
export function useSequence(lines: Line[]) {
  const [line, setLine] = useState<number>()
  const [heard, setHeard] = useState(false)
  const [failed, setFailed] = useState(false)
  const attempt = useRef(0)

  const listen = async () => {
    const own = ++attempt.current
    setFailed(false)
    const result = await playSequence(
      lines.map((l) => l.audioId),
      setLine,
    )
    if (own !== attempt.current) return
    setLine(undefined)
    setFailed(result === 'failed')
    if (result === 'done') setHeard(true)
  }
  return { line, heard, failed, setFailed, listen }
}
