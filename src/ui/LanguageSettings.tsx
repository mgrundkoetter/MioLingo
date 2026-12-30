import { useEffect, useRef, useState } from 'react'
import { apps, START, type AppInfo } from '../apps'
import { language } from '../language'
import { safariUrl } from '../platform/install'
import { canSwitch, languageSize, loadLanguage, removeLanguage } from '../platform/languages'
import { Confirm } from './Confirm'
import { useLoadedLanguages } from './hooks'
import { StoredSize } from './StoredSize'
import { Switch } from './Switch'

/** Adresse der Einstellungen, die gleich zu den Sprachen springt */
export const LANGUAGE_SETTINGS = '#/einstellungen/sprachen'

export function LanguageSettings() {
  const [loaded, refresh] = useLoadedLanguages()
  const [loading, setLoading] = useState<AppInfo>()
  const [progress, setProgress] = useState(0)
  const [removing, setRemoving] = useState<AppInfo>()
  const [message, setMessage] = useState('')
  const section = useRef<HTMLElement>(null)

  useEffect(() => {
    if (window.location.hash === LANGUAGE_SETTINGS) section.current?.scrollIntoView({ block: 'center' })
  }, [])

  const load = async (app: AppInfo) => {
    setRemoving(undefined)
    setMessage('')
    setProgress(0)
    setLoading(app)
    try {
      const complete = await loadLanguage(app, setProgress)
      await refresh()
      setMessage(
        `${app.language} ist geladen. Zum Wechseln tippst du auf der Startansicht oben auf den Globus.${complete ? '' : ' Einige Aufnahmen fehlen noch. Sie laden, sobald du die Sprache mit Internet öffnest.'}`,
      )
    } catch {
      setMessage(`${app.language} ließ sich nicht laden. Prüfe deine Verbindung und versuch es noch einmal.`)
    }
    setLoading(undefined)
  }

  const remove = async (app: AppInfo) => {
    setRemoving(undefined)
    await removeLanguage(app)
    await refresh()
    setMessage(`${app.language} ist entfernt. Dein Lernstand bleibt erhalten.`)
  }

  const toggle = (app: AppInfo, on: boolean) => {
    if (on) return void load(app)
    setMessage('')
    setRemoving(app)
  }

  if (!canSwitch()) {
    return (
      <section className="note">
        <h2>Sprachen</h2>
        <p>Diese App enthält nur {language.language}. In MioLingo hast du alle Sprachen in einer App.</p>
        <p>Dein Lernstand zieht mit einem Backup um: Sichere es hier, installiere MioLingo aus Safari und lade es dort in den Einstellungen.</p>
        <a className="btn" href={safariUrl(START)}>
          MioLingo in Safari öffnen
        </a>
      </section>
    )
  }

  return (
    <section className="note" ref={section}>
      <h2>Sprachen</h2>
      <p>Schalte ein, was du lernen möchtest. Eine Sprache lädt mit allen Aufnahmen 30 bis 45 MB, am besten im WLAN. Danach übst du auch ohne Internet. Jede Sprache hat ihren eigenen Lernstand. Die gerade geöffnete lässt sich nicht ausschalten. Neben dem Namen steht, wie viel Speicher die Sprache belegt.</p>
      <div>
        {apps.map((app) => (
          <Switch key={app.code} on={app === loading || loaded.includes(app)} disabled={app.code === language.code || !!loading} onChange={(on) => toggle(app, on)}>
            <span className="flag" aria-hidden="true">
              {app.flag}
            </span>
            {app.language}
            {loaded.includes(app) && <StoredSize measure={() => languageSize(app)} />}
          </Switch>
        ))}
      </div>
      {removing && (
        <Confirm
          question={`${removing.language} entfernen? Inhalte und Aufnahmen werden von diesem Gerät gelöscht. Dein Lernstand bleibt erhalten. Zum Weiterlernen musst du die Sprache mit Internet neu laden.`}
          action={`${removing.language} entfernen`}
          onConfirm={() => void remove(removing)}
          onCancel={() => setRemoving(undefined)}
        />
      )}
      {loading && <progress value={progress} max={100} aria-label={`${loading.language} lädt`} />}
      <p role="status">{loading ? `${loading.language} wird geladen, bitte lass die App offen …` : message}</p>
    </section>
  )
}
