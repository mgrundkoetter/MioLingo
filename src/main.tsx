import '@fontsource-variable/manrope'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '#sprache/theme.css'
import './styles/app.css'
import { resumeApp } from './platform/switch'
import { App } from './ui/App'

if (!resumeApp()) {
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <App />
    </StrictMode>,
  )
}
