import { useState } from 'react'
import type { Item } from '../../content'
import { playComparison, playRecording } from '../../platform/audio'
import { canRecord } from '../../platform/recorder'
import { Player } from '../controls'
import { useRecorder } from '../hooks'

type Props = { item: Item; recall: boolean; onDone: (results: Record<string, boolean>) => void }

/** Neue Sätze werden nachgesprochen, bekannte aus dem Deutschen abgerufen. */
export function SpeakStep({ item, recall, onDone }: Props) {
  const [revealed, setRevealed] = useState(!recall)
  const { state, url, error, toggle } = useRecorder((recording) => {
    setRevealed(true)
    void playComparison(item.id, recording)
  })
  const recording = state === 'recording'

  return (
    <>
      <h1>{recall ? 'Sag es auf Italienisch' : 'Hör zu und sprich nach'}</h1>
      <div className="prompt">
        {revealed && (
          <p className="phrase italian" lang="it">
            {item.it}
          </p>
        )}
        <p className={revealed ? undefined : 'phrase'}>{item.de}</p>
        {revealed && !recording && <Player itemId={item.id} autoPlay={!url} />}
      </div>

      {canRecord() && (
        <div className="recorder">
          <button className={`mic ${recording ? 'live' : ''}`} disabled={state === 'starting'} onClick={() => void toggle()}>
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
          {url && !recording && (
            <div className="player">
              <button className="btn" onClick={() => void playRecording(url)}>
                Meine Aufnahme
              </button>
              <button className="btn" onClick={() => void playComparison(item.id, url)}>
                Vergleichen
              </button>
            </div>
          )}
        </div>
      )}

      {revealed ? (
        <div className="bottom split">
          <button className="btn" disabled={recording} onClick={() => onDone({ [item.id]: false })}>
            Noch mal üben
          </button>
          <button className="btn primary" disabled={recording} onClick={() => onDone({ [item.id]: true })}>
            Ging gut
          </button>
        </div>
      ) : (
        <button className="btn bottom" disabled={recording} onClick={() => setRevealed(true)}>
          Lösung zeigen
        </button>
      )}
    </>
  )
}
