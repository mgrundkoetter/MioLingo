import { useEffect, useState } from 'react'
import { language } from '../language'
import { canSwitch, loadedLanguages } from '../platform/languages'

/** Kurzer Weg zum Sprachwechsel, sobald eine weitere Sprache auf dem Gerät liegt. Die erste holt man in den Einstellungen dazu. */
export function LanguageLink() {
  const [shown, setShown] = useState(false)
  useEffect(() => {
    if (canSwitch()) void loadedLanguages().then((loaded) => setShown(loaded.some(({ code }) => code !== language.code)))
  }, [])

  if (!shown) return null
  return (
    <a className="icon" href="#/sprachen" aria-label="Sprache wechseln">
      <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
        <circle cx="12" cy="12" r="9" />
        <path d="M3 12h18M12 3c5 5 5 13 0 18M12 3c-5 5-5 13 0 18" />
      </svg>
    </a>
  )
}
