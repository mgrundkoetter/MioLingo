import { useEffect, useState, type ReactNode } from 'react'
import type { Line } from '../content'
import { playAudio, playRecording, playSequence } from '../platform/audio'
import { canRecord } from '../platform/recorder'
import type { useRecorder } from './hooks'
import { LineText } from './LineText'
import { language } from '../language'

export const BackLink = () => (
  <nav className="topbar">
    <a href="#/">
      <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M15 5l-7 7 7 7" />
      </svg>
      Zurück
    </a>
  </nav>
)

export const CloseButton = ({ onClick }: { onClick: () => void }) => (
  <button className="icon" onClick={onClick} aria-label="Beenden">
    <svg viewBox="0 0 24 24" width="24" height="24" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" aria-hidden="true">
      <path d="M6 6l12 12M18 6L6 18" />
    </svg>
  </button>
)

export const ListenButton = ({ label, onClick }: { label: string; onClick: () => void }) => (
  <button className="btn listen" onClick={onClick}>
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M8 5v14l11-7z" />
    </svg>
    <span>{label}</span>
  </button>
)

export const SoundError = () => <p role="alert">Der Ton ließ sich nicht abspielen. Prüfe deine Verbindung und versuch es noch einmal.</p>

/** Als ref: setzt den Fokus, sobald das Element erscheint. */
export const focusOnMount = (element: HTMLElement | null) => element?.focus({ preventScroll: true })

type LinesProps = { lines: Line[]; disabled?: boolean; autoPlay?: boolean; literally?: boolean; translated?: boolean }

/** Sätze mit Übersetzung, ein Tipp spielt sie ab. */
export function Lines({ lines, disabled, autoPlay = false, literally, translated }: LinesProps) {
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    if (autoPlay) void playSequence(lines.map((l) => l.audioId)).then((result) => setFailed(result === 'failed'))
    // Nur beim Erscheinen, nicht bei jeder neuen Liste.
    // oxlint-disable-next-line react-hooks/exhaustive-deps
  }, [autoPlay])

  return (
    <>
      <ol className="rows story">
        {lines.map((l) => (
          <li key={l.audioId}>
            <button disabled={disabled} onClick={() => void playAudio(l.audioId).then((ok) => setFailed(!ok))}>
              <LineText line={l} literally={literally} translated={translated} />
            </button>
          </li>
        ))}
      </ol>
      {failed && <SoundError />}
    </>
  )
}

/** Text zum Lesen, umschaltbar auf Wort für Wort. Ohne `translated` steht zuerst nur das Original da. */
export function ReadableLines({ lines, translated = true }: { lines: Line[]; translated?: boolean }) {
  const [literally, setLiterally] = useState(false)
  return (
    <div>
      <button className="link" onClick={() => setLiterally(!literally)}>
        {literally ? (translated ? 'Ganze Sätze' : `Nur ${language.language}`) : 'Wort für Wort'}
      </button>
      <Lines lines={lines} literally={literally} translated={translated} />
    </div>
  )
}

/** Wiedergabe in normalem und langsamem Tempo. */
export function Player({ itemId, autoPlay = false, large = false }: { itemId: string; autoPlay?: boolean; large?: boolean }) {
  const [failed, setFailed] = useState(false)
  const play = async (slow: boolean) => setFailed(!(await playAudio(itemId, slow)))

  useEffect(() => {
    if (!autoPlay) return
    let current = true
    void playAudio(itemId).then((ok) => current && setFailed(!ok))
    return () => {
      current = false
    }
  }, [itemId, autoPlay])

  return (
    <div className={`player ${large ? 'large' : ''}`}>
      <button type="button" className="btn listen" onClick={() => void play(false)}>
        <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" fill="currentColor">
          <path d="M4 9v6h4l5 4V5L8 9z" />
          <path d="M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        </svg>
        <span>Anhören</span>
      </button>
      <button type="button" className="btn" onClick={() => void play(true)}>
        Langsam
      </button>
      {failed && <SoundError />}
    </div>
  )
}

type RecorderProps = { recorder: ReturnType<typeof useRecorder>; children?: ReactNode }

/** Aufnehmen und anhören. Weitere Knöpfe erscheinen neben der fertigen Aufnahme. */
export function Recorder({ recorder: { state, url, error, toggle }, children }: RecorderProps) {
  if (!canRecord()) return null
  const recording = state === 'recording'

  return (
    <div className="recorder">
      <button className={`mic ${recording ? 'live' : ''}`} disabled={state === 'starting' || state === 'stopping'} onClick={() => void toggle()}>
        <svg viewBox="0 0 24 24" width="44" height="44" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
          {recording ? (
            <rect x="7" y="7" width="10" height="10" rx="2" fill="currentColor" />
          ) : (
            <>
              <rect x="9" y="3" width="6" height="11" rx="3" fill="currentColor" />
              <path d="M5 11a7 7 0 0 0 14 0M12 18v3" />
            </>
          )}
        </svg>
        <span className="visually-hidden">{recording ? 'Aufnahme beenden' : 'Aufnehmen'}</span>
      </button>
      <p aria-live="polite">{error ?? (recording ? 'Sprich jetzt, dann tippe auf Stopp' : url ? 'Noch mal aufnehmen' : 'Tippe und sprich')}</p>
      {url && state === 'idle' && (
        <div className="player">
          <button className="btn" onClick={() => void playRecording(url)}>
            Meine Aufnahme
          </button>
          {children}
        </div>
      )}
    </div>
  )
}
