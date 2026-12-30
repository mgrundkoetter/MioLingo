import { apps, type AppInfo } from '../apps'
import { audioStore, storeClips } from './clips'
import { isApple, isInstalled } from './install'
import { storedSize } from './space'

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

/** Zwischenspeicher einer Sprache: Seiten und Aufnahmen */
const storesOf = async (app: AppInfo) => (await caches.keys()).filter((name) => name === audioStore(app) || name.endsWith(scopeOf(app)))

/** Belegter Speicher in Bytes, ohne den Lernstand. Solange die Sprache noch eingerichtet wird, ist es 0. */
export const languageSize = async (app: AppInfo) => ((await loadedLanguages()).includes(app) ? storedSize(await storesOf(app)) : 0)

const LOAD_LIMIT = 60_000
const PROGRESS_INTERVAL = 250

/** Dateien einer Sprache mit ihrer Größe in Bytes, vom Build aufgelistet */
type Files = { pages: Record<string, number>; clips: Record<string, number> }

const listFiles = async ({ path }: AppInfo): Promise<Files> => (await fetch(`${path}dateien.json`, { cache: 'no-cache' })).json()

/** Ein Service Worker nennt keinen Fortschritt, legt seine Dateien aber einzeln ab. Deshalb zählt, was schon auf dem Gerät liegt. */
async function loadedPercent(app: AppInfo, { pages, clips }: Files) {
  const stores = await Promise.all((await storesOf(app)).map((name) => caches.open(name)))
  const requests = (await Promise.all(stores.map((store) => store.keys()))).flat()
  const stored = new Set(requests.map(({ url }) => url.replace(/\?__WB_REVISION__=.*/, '')))
  let done = 0
  let total = 0
  for (const [url, size] of Object.entries({ ...pages, ...clips })) {
    total += size
    if (stored.has(scopeOf(app) + url)) done += size
  }
  return (done / total) * 100
}

/** Meldet den Fortschritt, bis die gelieferte Funktion aufgerufen wird. */
function watchLoading(app: AppInfo, files: Files, onProgress: (percent: number) => void) {
  let watching = true
  const watch = async () => {
    while (watching) {
      const percent = await loadedPercent(app, files)
      if (watching) onProgress(percent)
      await new Promise((resolve) => setTimeout(resolve, PROGRESS_INTERVAL))
    }
  }
  watch().catch(() => {})
  return () => {
    watching = false
  }
}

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
 * Lädt eine Sprache mit allen Aufnahmen. Liefert false, wenn am Ende welche fehlen. Die Sprache ist dann trotzdem nutzbar und holt sie beim Öffnen nach.
 * Verlässt man eine Seite, während ihr Service Worker eingerichtet wird, antwortet WebKit für diese Adresse oft nicht mehr.
 * Deshalb wird eine geladene Sprache nicht noch einmal angemeldet, und das Warten hat eine Grenze.
 */
export async function loadLanguage(app: AppInfo, onProgress: (percent: number) => void) {
  if (!('serviceWorker' in navigator)) return true
  if ((await loadedLanguages()).includes(app)) return true
  const limit = new Promise<never>((_, reject) => setTimeout(() => reject(new Error(`Zeit abgelaufen: ${app.path}`)), LOAD_LIMIT))
  const files = await Promise.race([listFiles(app), limit])
  const stop = watchLoading(app, files, onProgress)
  try {
    await Promise.race([install(app), limit])
    const clips = Object.keys(files.clips).map((url) => scopeOf(app) + url)
    return await storeClips(audioStore(app), clips).then(
      () => true,
      () => false,
    )
  } finally {
    stop()
  }
}

/** Gibt den Speicherplatz frei, der Lernstand bleibt. */
export async function removeLanguage(app: AppInfo) {
  const scope = scopeOf(app)
  const registration = (await navigator.serviceWorker.getRegistrations()).find((r) => r.scope === scope)
  await registration?.unregister()
  await Promise.all((await storesOf(app)).map((name) => caches.delete(name)))
}
