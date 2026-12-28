import { useState } from 'react'
import { isPronunciationOn, releasePronunciation, turnPronunciationOff, turnPronunciationOn } from '../platform/pronunciation'

export function PronunciationSettings() {
  const [on, setOn] = useState(isPronunciationOn)
  const [progress, setProgress] = useState<number>()
  const [failed, setFailed] = useState(false)

  const turnOn = async () => {
    setFailed(false)
    setProgress(0)
    try {
      await turnPronunciationOn(setProgress)
      setOn(true)
    } catch {
      setFailed(true)
    }
    releasePronunciation()
    setProgress(undefined)
  }
  const turnOff = async () => {
    await turnPronunciationOff()
    setOn(false)
  }

  return (
    <section className="note">
      <h2>Aussprache bewerten</h2>
      <p>
        {on
          ? 'Ist eingeschaltet. Nach jeder Aufnahme siehst du, welche Wörter gut zu verstehen waren. Nur freies Erzählen wird nicht bewertet, weil es dort keinen festen Text gibt.'
          : 'Dein iPhone hört sich deine Aufnahmen beim Nachsprechen an und zeigt, welche Wörter gut zu verstehen waren. Dafür lädt es einmalig rund 90 MB von Hugging Face, am besten im WLAN. Deine Aufnahmen bleiben auf dem Gerät.'}
      </p>
      {progress !== undefined ? (
        <>
          <progress value={progress} max={100} aria-label="Sprachmodell lädt" />
          <p role="status">{progress < 100 ? 'Lädt, bitte lass die App offen.' : 'Gleich fertig.'}</p>
        </>
      ) : on ? (
        <button className="btn" onClick={() => void turnOff()}>
          Ausschalten und Speicher freigeben
        </button>
      ) : (
        <button className="btn" onClick={() => void turnOn()}>
          Einschalten
        </button>
      )}
      {failed && <p role="alert">Das Laden hat nicht geklappt. Prüfe deine Verbindung und versuch es noch einmal.</p>}
    </section>
  )
}
