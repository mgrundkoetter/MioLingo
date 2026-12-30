import { useState } from 'react'
import { isPronunciationOn, pronunciationSize, releasePronunciation, turnPronunciationOff, turnPronunciationOn } from '../platform/pronunciation'
import { Confirm } from './Confirm'
import { StoredSize } from './StoredSize'
import { Switch } from './Switch'

export function PronunciationSettings() {
  const [on, setOn] = useState(isPronunciationOn)
  const [progress, setProgress] = useState<number>()
  const [failed, setFailed] = useState(false)
  const [leaving, setLeaving] = useState(false)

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
    setLeaving(false)
    await turnPronunciationOff()
    setOn(false)
  }

  return (
    <section className="note">
      <h2>Aussprache bewerten</h2>
      <p>
        {on
          ? 'Nach jeder Aufnahme siehst du, welche Wörter gut zu verstehen waren. Nur freies Erzählen wird nicht bewertet, weil es dort keinen festen Text gibt.'
          : 'Dein Gerät hört sich deine Aufnahmen beim Nachsprechen an und zeigt, welche Wörter gut zu verstehen waren. Dafür lädt es einmalig rund 90 MB von Hugging Face, am besten im WLAN. Deine Aufnahmen bleiben auf dem Gerät.'}
      </p>
      <Switch on={on || progress !== undefined} disabled={progress !== undefined} onChange={(next) => (next ? void turnOn() : setLeaving(true))}>
        Aussprache bewerten
        {on && <StoredSize measure={pronunciationSize} />}
      </Switch>
      {progress !== undefined && (
        <>
          <progress value={progress} max={100} aria-label="Sprachmodell lädt" />
          <p role="status">{progress < 100 ? 'Lädt, bitte lass die App offen.' : 'Gleich fertig.'}</p>
        </>
      )}
      {leaving && (
        <Confirm
          question="Bewertung ausschalten? Das Sprachmodell wird von diesem Gerät gelöscht. Beim nächsten Einschalten lädt es wieder rund 90 MB."
          action="Ausschalten und löschen"
          onConfirm={() => void turnOff()}
          onCancel={() => setLeaving(false)}
        />
      )}
      {failed && <p role="alert">Das Laden hat nicht geklappt. Prüfe deine Verbindung und versuch es noch einmal.</p>}
    </section>
  )
}
