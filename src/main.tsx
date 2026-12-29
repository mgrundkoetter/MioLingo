import '@fontsource-variable/manrope'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '#sprache/theme.css'
import './styles/app.css'
import { language } from './language'
import { rememberLanguage } from './platform/languages'
import { App } from './ui/App'

rememberLanguage(language.path)

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
