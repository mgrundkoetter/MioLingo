import { apps, type AppInfo } from '../apps'
import { isApple, isInstalled } from './install'

const SHARED = 'lingo.gemeinsam'
const LAST = 'lingo.zuletzt'

/** iOS gibt jeder installierten App eigenen Speicher. Der Eintrag der Startseite fehlt deshalb in Apps, die nur eine Sprache enthalten. */
export const canSwitch = () => !isApple() || !isInstalled() || localStorage.getItem(SHARED) === 'an'

export const markShared = () => localStorage.setItem(SHARED, 'an')

export const rememberLanguage = (path: string) => localStorage.setItem(LAST, path)

/** Vor der Startseite lag Italienisch unter ihrer Adresse. Wer dort schon gelernt hat, landet wieder dort. */
export const lastLanguage = () =>
  apps.find(({ path }) => path === localStorage.getItem(LAST)) ?? apps.find(({ code, storage }) => code === 'it' && localStorage.getItem(`${storage}.progress`))

const scopeOf = ({ path }: AppInfo) => location.origin + path

/** Eine Sprache liegt auf dem Gerät, sobald ihr Service Worker eingerichtet ist. */
export async function loadedLanguages(): Promise<AppInfo[]> {
  if (!('serviceWorker' in navigator)) return []
  const scopes = (await navigator.serviceWorker.getRegistrations()).filter((r) => r.active).map((r) => r.scope)
  return apps.filter((app) => scopes.includes(scopeOf(app)))
}

const LOAD_LIMIT = 60_000

async function install({ path }: AppInfo) {
  const { active, waiting, installing } = await navigator.serviceWorker.register(`${path}sw.js`, { scope: path })
  const worker = active ?? waiting ?? installing
  if (!worker) throw new Error(`Nicht geladen: ${path}`)
  await new Promise<void>((resolve, reject) => {
    const check = () => {
      if (worker.state === 'activated') resolve()
      if (worker.state === 'redundant') reject(new Error(`Nicht geladen: ${path}`))
    }
    worker.addEventListener('statechange', check)
    check()
  })
}

/**
 * Lädt alles außer den Aufnahmen. Die holt die Sprache selbst, passend zum Lernstand.
 * Verlässt man eine Seite, während ihr Service Worker eingerichtet wird, antwortet WebKit für diese Adresse oft nicht mehr.
 * Deshalb wird eine geladene Sprache nicht noch einmal angemeldet, und das Warten hat eine Grenze.
 */
export async function loadLanguage(app: AppInfo) {
  if (!('serviceWorker' in navigator)) return
  if ((await loadedLanguages()).includes(app)) return
  const limit = new Promise<never>((_, reject) => setTimeout(() => reject(new Error(`Zeit abgelaufen: ${app.path}`)), LOAD_LIMIT))
  await Promise.race([install(app), limit])
}

/** Gibt den Speicherplatz frei, der Lernstand bleibt. */
export async function removeLanguage(app: AppInfo) {
  const scope = scopeOf(app)
  const registration = (await navigator.serviceWorker.getRegistrations()).find((r) => r.scope === scope)
  await registration?.unregister()
  const names = (await caches.keys()).filter((name) => name === audioStore(app) || name.endsWith(scope))
  await Promise.all(names.map((name) => caches.delete(name)))
}

export const audioStore = ({ storage }: Pick<AppInfo, 'storage'>) => `${storage}-audio`
