import { language } from '../language'
import { BackLink } from './controls'
import { useLoadedLanguages } from './hooks'
import { LANGUAGE_SETTINGS } from './LanguageSettings'

/** Wechselt zwischen den Sprachen auf dem Gerät. */
export function LanguagesView() {
  const [loaded] = useLoadedLanguages()
  return (
    <main className="page">
      <header className="hero">
        <BackLink />
        <h1>Sprachen</h1>
      </header>
      <ul className="flags">
        {loaded.map((app) => (
          <li key={app.code}>
            <a href={app.code === language.code ? '#/' : app.path} aria-current={app.code === language.code || undefined}>
              <span className="flag" aria-hidden="true">
                {app.flag}
              </span>
              <span className="strong">{app.language}</span>
            </a>
          </li>
        ))}
      </ul>
      <a className="link" href={LANGUAGE_SETTINGS}>
        Sprachen hinzufügen oder entfernen
      </a>
    </main>
  )
}
