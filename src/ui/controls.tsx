import { useEffect, useState } from 'react'
import { playAudio } from '../platform/audio'

export const BackLink = () => (
  <nav className="topbar">
    <a href="#/">Zurück</a>
  </nav>
)

/** Wiedergabe in normalem und langsamem Tempo. */
export function Player({ itemId, autoPlay = false }: { itemId: string; autoPlay?: boolean }) {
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
    <div className="player">
      <button type="button" className="btn" onClick={() => void play(false)}>
        <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" fill="currentColor">
          <path d="M4 9v6h4l5 4V5L8 9z" />
          <path d="M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        </svg>
        Anhören
      </button>
      <button type="button" className="btn" onClick={() => void play(true)}>
        Langsam
      </button>
      {failed && <p role="alert">Der Ton ließ sich nicht abspielen. Tippe noch einmal auf „Anhören“.</p>}
    </div>
  )
}
