import { useEffect, useState, type MouseEvent } from 'react'
import { START, type AppInfo } from '../apps'
import { language, otherApps } from '../language'
import { safariUrl } from '../platform/install'
import { canSwitch, loadedLanguages, loadLanguage, removeLanguage } from '../platform/languages'

export function LanguageSettings() {
  const [loaded, setLoaded] = useState<AppInfo[]>([])
  const [loading, setLoading] = useState<AppInfo>()
  const [message, setMessage] = useState('')

  const refresh = () => loadedLanguages().then(setLoaded)
  useEffect(() => void refresh(), [])

  /** Erst laden, dann wechseln. Ohne Internet bliebe die App sonst auf einer Fehlerseite stehen. */
  const open = async (event: MouseEvent, app: AppInfo) => {
    event.preventDefault()
    if (loading) return
    setMessage('')
    setLoading(app)
    try {
      await loadLanguage(app)
      location.assign(app.path)
    } catch {
      setMessage(`${app.language} ließ sich nicht laden. Prüfe deine Verbindung und versuch es noch einmal.`)
    }
    setLoading(undefined)
  }

  const remove = async (app: AppInfo) => {
    await removeLanguage(app)
    await refresh()
    setMessage(`${app.language} ist entfernt. Dein Lernstand bleibt erhalten.`)
  }

  if (!canSwitch()) {
    return (
      <section className="note">
        <h2>Andere Sprachen</h2>
        <p>Diese App enthält nur {language.language}. In MioLingo hast du alle Sprachen in einer App.</p>
        <p>Dein Lernstand zieht mit einem Backup um: Sichere es hier, installiere MioLingo aus Safari und lade es dort in den Einstellungen.</p>
        <a className="btn" href={safariUrl(START)}>
          MioLingo in Safari öffnen
        </a>
      </section>
    )
  }

  const removable = otherApps.filter((app) => loaded.some(({ code }) => code === app.code))

  return (
    <section className="note">
      <h2>Andere Sprachen</h2>
      <p>Tippe auf eine Flagge, um die Sprache zu wechseln. Jede hat ihren eigenen Lernstand und wird erst geladen, wenn du sie öffnest.</p>
      <ul className="flags">
        {otherApps.map((app) => (
          <li key={app.code}>
            <a href={app.path} onClick={(event) => void open(event, app)}>
              <span className="flag" aria-hidden="true">
                {app.flag}
              </span>
              <span className="strong">{app.language}</span>
              <span className="small">{app.name}</span>
            </a>
          </li>
        ))}
      </ul>
      <p role="status">{loading ? `${loading.language} wird geladen …` : message}</p>
      {removable.length > 0 && (
        <>
          <p className="small">Entfernen gibt den Speicher einer Sprache frei. Das geht bei jeder, die gerade nicht geöffnet ist.</p>
          {removable.map((app) => (
            <button key={app.code} className="btn" onClick={() => void remove(app)}>
              {app.language} entfernen
            </button>
          ))}
        </>
      )}
    </section>
  )
}
