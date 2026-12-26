import versions from 'virtual:audio-versions'

// iOS gibt ein Audio-Element erst nach einer Berührung frei. Deshalb spielt
// ein einziges Element alles ab, und unlockAudio läuft beim Sitzungsstart.

const SILENCE =
  'data:audio/wav;base64,UklGRiYAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQIAAACAgA=='

const STORE = 'miolingo-audio'

const player = new Audio()
const cache = new Map<string, Promise<string>>()
let latest = 0

const urlOf = (itemId: string) => `${import.meta.env.BASE_URL}audio/${itemId}.mp3?v=${versions[itemId]}`

/** Holt eine Datei aus dem Gerätespeicher oder lädt sie und legt sie dort ab. */
async function fetchAudio(itemId: string): Promise<Response> {
  const url = urlOf(itemId)
  const store = 'caches' in window ? await caches.open(STORE).catch(() => undefined) : undefined
  const stored = await store?.match(url)
  if (stored) return stored
  const response = await fetch(url)
  if (!response.ok) throw new Error(`Audio fehlt: ${itemId}`)
  await store?.put(url, response.clone()).catch(() => {})
  return response
}

// Als Blob, weil Safari für Audio-Adressen Teilanfragen stellt, die offline scheitern.
function source(itemId: string): Promise<string> {
  let url = cache.get(itemId)
  if (!url) {
    url = fetchAudio(itemId).then(async (response) => URL.createObjectURL(await response.blob()))
    url.catch(() => cache.delete(itemId))
    cache.set(itemId, url)
  }
  return url
}

/** Hält die Dateien für die Nutzung ohne Internet bereit und räumt veraltete weg. */
export async function keepAudio(itemIds: string[]) {
  if (!('caches' in window)) return
  const store = await caches.open(STORE)
  const valid = new Set(Object.keys(versions).map((id) => new URL(urlOf(id), location.href).href))
  const stored = await store.keys()
  await Promise.all(stored.filter((r) => !valid.has(r.url)).map((r) => store.delete(r)))

  const present = new Set(stored.map((r) => r.url))
  const missing = itemIds.filter((id) => !present.has(new URL(urlOf(id), location.href).href))
  for (let i = 0; i < missing.length; i += 6) await Promise.allSettled(missing.slice(i, i + 6).map(fetchAudio))
}

export function unlockAudio() {
  player.src = SILENCE
  player.play().catch(() => {})
}

export const preloadAudio = (itemIds: string[]) => itemIds.forEach((id) => void source(id).catch(() => {}))

async function play(url: string | Promise<string>, rate = 1): Promise<boolean> {
  const request = ++latest
  try {
    const src = await url
    if (request !== latest) return true
    player.src = src
    player.defaultPlaybackRate = player.playbackRate = rate
    await player.play()
    return true
  } catch (error) {
    // Ein neuer Abspielbefehl bricht den alten ab, das ist kein Fehler.
    return error instanceof DOMException && error.name === 'AbortError'
  }
}

/** Liefert false, wenn der Ton nicht abgespielt werden konnte. */
export const playAudio = (itemId: string, slow = false) => play(source(itemId), slow ? 0.65 : 1)

export const playRecording = (url: string) => play(url)

export type Playback = 'done' | 'stopped' | 'failed'

/** Spielt mehrere Aufnahmen nacheinander. Bricht ab, sobald etwas anderes startet oder der Ton fehlt. */
async function playInOrder(urls: (() => string | Promise<string>)[], onStart?: (index: number) => void): Promise<Playback> {
  for (const [i, url] of urls.entries()) {
    onStart?.(i)
    const request = latest + 1
    const audible = await play(url())
    if (request !== latest) return 'stopped'
    if (!audible) return 'failed'
    if (!player.paused) {
      await new Promise((resolve) => {
        for (const event of ['ended', 'pause', 'emptied']) player.addEventListener(event, resolve, { once: true })
      })
    }
    if (request !== latest || !player.ended) return 'stopped'
  }
  return 'done'
}

export const playSequence = (itemIds: string[], onStart?: (index: number) => void) =>
  playInOrder(
    itemIds.map((id) => () => source(id)),
    onStart,
  )

/** Spielt das Original und direkt danach die eigene Aufnahme. */
export const playComparison = (itemId: string, recordingUrl: string) => playInOrder([() => source(itemId), () => recordingUrl])

export function stopAudio() {
  latest++
  player.pause()
}
