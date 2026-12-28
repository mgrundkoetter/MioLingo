import { useState } from 'react'
import { units } from '../content'
import type { Day } from '../core/dates'
import { belongsTo, emptyProgress, parseProgress, type Progress } from '../core/progress'
import { exportProgress } from '../platform/storage'
import { BackLink } from './controls'
import { browserUrl, isInstalled } from '../platform/install'
import { MicrophoneSettings } from './MicrophoneSettings'
import { PronunciationSettings } from './PronunciationSettings'
import { language, otherApps } from '../language'
import { appVersion, reportUrl } from './report'

type Props = { progress: Progress; today: Day; onReplace: (progress: Progress) => void }

type Pending = { progress: Progress; question: string; action: string }

export function SettingsView({ progress, today, onReplace }: Props) {
  const [pending, setPending] = useState<Pending>()
  const [message, setMessage] = useState('')

  const read = async (file: File | undefined) => {
    if (!file) return
    setMessage('')
    try {
      const loaded = parseProgress(await file.text())
      if (!belongsTo(units, loaded)) {
        setPending(undefined)
        return setMessage('Dieses Backup gehört zu einer anderen Sprache.')
      }
      setPending({
        progress: loaded,
        question: `Das Backup enthält ${Object.keys(loaded.cards).length} geübte Inhalte. Dein jetziger Lernstand wird ersetzt.`,
        action: 'Backup übernehmen',
      })
    } catch {
      setPending(undefined)
      setMessage('Diese Datei ist kein Backup dieser App.')
    }
  }

  const save = () =>
    exportProgress(progress, `${language.storage}-${today}.json`).catch(() => setMessage('Das Backup ließ sich nicht sichern.'))

  return (
    <main className="page">
      <header className="hero">
        <BackLink />
        <h1>Einstellungen</h1>
      </header>

      <section className="note">
        <h2>Backup</h2>
        <p>Dein Lernstand liegt nur auf diesem Gerät. Sichere ihn ab und zu, zum Beispiel in der Dateien-App.</p>
        <button className="btn" onClick={() => void save()}>
          Backup sichern
        </button>
        <label className="btn">
          Backup laden
          <input
            className="visually-hidden"
            type="file"
            accept="application/json,.json"
            onChange={(e) => {
              void read(e.target.files?.[0])
              e.target.value = ''
            }}
          />
        </label>
      </section>

      <PronunciationSettings />
      <MicrophoneSettings />

      <section className="note">
        <h2>Tägliche Erinnerung</h2>
        <p>Dein iPhone kann dich mit der App „Kurzbefehle“ jeden Tag ans Üben erinnern.</p>
        <ol className="steps">
          <li>Öffne „Kurzbefehle“ und tippe unten auf „Automation“, dann auf das Plus.</li>
          <li>Wähle „Tageszeit“, stelle deine Uhrzeit und „Täglich“ ein.</li>
          <li>Wähle „Sofort ausführen“, damit keine Rückfrage kommt.</li>
          <li>Füge die Aktion „Mitteilung anzeigen“ hinzu und schreib zum Beispiel „Zeit für {language.language}“.</li>
        </ol>
      </section>

      <section className="note">
        <h2>Fehler melden</h2>
        <p>Ist dir ein falscher Text, eine schlechte Aufnahme oder ein Fehler in der App aufgefallen? Sag es uns auf GitHub. Du brauchst dafür ein kostenloses Konto.</p>
        <p>
          Deine Version: <span className="strong">{appVersion}</span>
        </p>
        <a className="btn" href={reportUrl} target="_blank" rel="noreferrer">
          Fehler melden
        </a>
      </section>

      {otherApps.map((app) => (
        <section key={app.code} className="note">
          <h2>{app.name}</h2>
          <p>Die gleiche App für {app.language}, mit eigenem Lernstand. Öffne in Safari diese Adresse und leg sie auf den Home-Bildschirm:</p>
          <a className="link address" href={browserUrl(app.path)}>
            {location.host + app.path}
          </a>
          {!isInstalled() && (
            <a className="btn" href={app.path}>
              {app.name} öffnen
            </a>
          )}
        </section>
      ))}

      <section className="note">
        <h2>Neu beginnen</h2>
        <p>Löscht Serie, Lektionen und Wiederholungen.</p>
        <button
          className="btn"
          onClick={() =>
            setPending({ progress: emptyProgress(), question: 'Dein ganzer Lernstand wird gelöscht.', action: 'Endgültig löschen' })
          }
        >
          Lernstand löschen
        </button>
      </section>

      <div aria-live="polite">
        {message && <p>{message}</p>}
        {pending && (
          <section className="note confirm">
            <p className="strong">{pending.question}</p>
            <button
              className="btn primary"
              onClick={() => {
                onReplace(pending.progress)
                setPending(undefined)
                setMessage('Erledigt.')
              }}
            >
              {pending.action}
            </button>
            <button className="btn" onClick={() => setPending(undefined)}>
              Abbrechen
            </button>
          </section>
        )}
      </div>
    </main>
  )
}
