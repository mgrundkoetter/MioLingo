import { language, otherApps } from '../language'
import { browserUrl, isApple, isInstalled } from './install'

const SHARED = 'lingo.gemeinsam'
const LAST = 'lingo.zuletzt'

/** Alle Sprachen liegen unterhalb dieser Adresse, nur diese App kann installiert zu ihnen wechseln. */
const isRoot = otherApps.every(({ path }) => path.startsWith(language.path))

/** iOS gibt jeder installierten App eigenen Speicher. Ein Eintrag der obersten App steht deshalb nur dort, wo der Wechsel im Fenster bleibt. */
export const canSwitch = () => isApple() && isInstalled() && (isRoot || localStorage.getItem(SHARED) === 'an')

export const appUrl = (path: string) => (canSwitch() ? location.origin + path : browserUrl(path))

export const rememberApp = (path: string) => {
  if (canSwitch()) localStorage.setItem(LAST, path)
}

/** Öffnet beim Start die zuletzt gewählte Sprache. Wahr, wenn die Seite dafür gewechselt wird. */
export function resumeApp(): boolean {
  if (!isRoot || !canSwitch()) return false
  localStorage.setItem(SHARED, 'an')
  const last = otherApps.find(({ path }) => path === localStorage.getItem(LAST))
  if (last) location.replace(last.path)
  return !!last
}
