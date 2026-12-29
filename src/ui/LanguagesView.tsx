import { BackLink } from './controls'
import { LanguageSettings } from './LanguageSettings'

export const LanguagesView = () => (
  <main className="page">
    <header className="hero">
      <BackLink />
      <h1>Sprachen</h1>
    </header>
    <LanguageSettings />
  </main>
)
