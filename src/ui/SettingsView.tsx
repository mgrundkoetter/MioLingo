import { useState } from 'react'
import { paths, units, type Path } from '../content'
import type { Day } from '../core/dates'
import { pathOf } from '../core/path'
import { keepTiles } from '../core/picture'
import { firstOpenUnit } from '../core/session'
import { belongsTo, emptyProgress, parseProgress, type Progress } from '../core/progress'
import { saveJson } from '../platform/storage'
import { BackLink } from './controls'
import { Confirm } from './Confirm'
import { AnswerSettings } from './AnswerSettings'
import { Icon } from './Icon'
import { LanguageSettings } from './LanguageSettings'
import { MicrophoneSettings } from './MicrophoneSettings'
import { PronunciationSettings } from './PronunciationSettings'
import { language } from '../language'
import { appVersion, reportUrl } from './report'

type Props = { progress: Progress; today: Day; onReplace: (progress: Progress) => void; onPlacement: () => void; onPath: (id: Path['id']) => void }

/** Hinweise zum Backup stehen oben, die zum Löschen unter ihrem Knopf. */
type Place = 'backup' | 'reset'

type Pending = { progress: Progress; question: string; action: string }

const showUp = (element: HTMLElement | null) => element?.scrollIntoView({ block: 'center' })

export function SettingsView({ progress, today, onReplace, onPlacement, onPath }: Props) {
  const path = pathOf(paths, progress)
  const [pending, setPending] = useState<Pending>()
  const [message, setMessage] = useState('')
  const [place, setPlace] = useState<Place>('backup')

  const read = async (file: File | undefined) => {
    if (!file) return
    setPlace('backup')
    setPending(undefined)
    setMessage('')
    try {
      const loaded = parseProgress(await file.text())
      if (!belongsTo(units, loaded)) {
        return setMessage('Dieses Backup gehört zu einer anderen Sprache.')
      }
      setPending({
        progress: keepTiles(units, loaded),
        question: `Das Backup enthält ${Object.keys(loaded.cards).length} geübte Inhalte. Dein jetziger Lernstand wird ersetzt.`,
        action: 'Backup übernehmen',
      })
    } catch {
      setMessage('Diese Datei ist kein Backup dieser App.')
    }
  }

  const save = () => {
    setPlace('backup')
    setPending(undefined)
    setMessage('')
    return saveJson(progress, `${language.storage}-${today}.json`).catch(() => setMessage('Das Backup ließ sich nicht sichern.'))
  }

  const notice = (at: Place) => (
    <div aria-live="polite" className="notice">
      {at === place && message && <p ref={showUp}>{message}</p>}
      {at === place && pending && (
        <Confirm
          question={pending.question}
          action={pending.action}
          danger={at === 'reset'}
          onConfirm={() => {
            onReplace(pending.progress)
            setPending(undefined)
            setMessage('Erledigt.')
          }}
          onCancel={() => setPending(undefined)}
        />
      )}
    </div>
  )

  return (
    <main className="page">
      <div className="hero pinned">
        <BackLink />
      </div>
      <header className="hero">
        <h1>Einstellungen</h1>
      </header>
      {notice('backup')}

      <div className="sides">
        <div>
          <section className="note">
            <h2>Backup</h2>
            <p>Dein Lernstand liegt nur auf diesem Gerät. Sichere ihn ab und zu, zum Beispiel in der Dateien-App.</p>
            <button className="btn" onClick={() => void save()}>
              <Icon name="download" />
              Backup sichern
            </button>
            <label className="btn">
              <Icon name="upload" />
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

          {paths.length > 1 && (
            <section className="note">
              <h2>Lernpfad</h2>
              <p>Bestimmt, welche Einheiten drankommen. Wörter, Serie und Rekorde gelten für beide.</p>
              <div className="column">
                {paths.map((p) => (
                  <button key={p.id} className="choice" aria-pressed={p === path} onClick={() => p !== path && onPath(p.id)}>
                    {p.title}
                  </button>
                ))}
              </div>
            </section>
          )}

          {firstOpenUnit(path.units, progress) < path.units.length - 1 && (
            <section className="note">
              <h2>Einstufung</h2>
              <p>Du kannst schon mehr, als deine nächste Lektion verlangt? Ein Test von etwa fünf Minuten sucht die passende Einheit. Dein Lernstand bleibt erhalten.</p>
              <button className="btn" onClick={onPlacement}>
                Einstufen
              </button>
            </section>
          )}

          <PronunciationSettings />
          <MicrophoneSettings />
          <AnswerSettings />

          <section className="note">
            <h2>Tägliche Erinnerung</h2>
            <p>Dein iPhone oder iPad kann dich mit der App „Kurzbefehle“ jeden Tag ans Üben erinnern.</p>
            <ol className="steps">
              <li>Öffne „Kurzbefehle“ und tippe unten auf „Automation“, dann auf das Plus.</li>
              <li>Wähle „Tageszeit“, stelle deine Uhrzeit und „Täglich“ ein.</li>
              <li>Wähle „Sofort ausführen“, damit keine Rückfrage kommt.</li>
              <li>Füge die Aktion „Mitteilung anzeigen“ hinzu und schreib zum Beispiel „Zeit für {language.language}“.</li>
            </ol>
          </section>
        </div>
        <div>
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

          <LanguageSettings />

          <section className="note">
            <h2>Neu beginnen</h2>
            <p>Löscht Serie, Lektionen und Wiederholungen.</p>
            <button
              className="btn danger"
              onClick={() => {
                setPlace('reset')
                setMessage('')
                setPending({ progress: emptyProgress(), question: 'Dein ganzer Lernstand wird gelöscht.', action: 'Endgültig löschen' })
              }}
            >
              Lernstand löschen
            </button>
          </section>

          {notice('reset')}
        </div>
      </div>
    </main>
  )
}
