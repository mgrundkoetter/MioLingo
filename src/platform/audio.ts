// iOS gibt ein Audio-Element erst nach einer Berührung frei. Deshalb spielt
// ein einziges Element alles ab, und unlockAudio läuft beim Sitzungsstart.

const SILENCE =
  'data:audio/wav;base64,UklGRiYAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQIAAACAgA=='

const player = new Audio()
const cache = new Map<string, Promise<string>>()
let latest = 0

// Als Blob geladen, weil Safari sonst Range-Anfragen stellt, die der
// Service Worker nicht beantwortet.
function source(itemId: string): Promise<string> {
  let url = cache.get(itemId)
  if (!url) {
    url = fetch(`${import.meta.env.BASE_URL}audio/${itemId}.mp3`).then(async (response) => {
      if (!response.ok) throw new Error(`Audio fehlt: ${itemId}`)
      return URL.createObjectURL(await response.blob())
    })
    url.catch(() => cache.delete(itemId))
    cache.set(itemId, url)
  }
  return url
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

/** Spielt das Original und direkt danach die eigene Aufnahme. */
export async function playComparison(itemId: string, recordingUrl: string) {
  if (!(await playAudio(itemId))) return playRecording(recordingUrl)
  const request = latest
  await new Promise((resolve) => {
    player.addEventListener('ended', resolve, { once: true })
    player.addEventListener('pause', resolve, { once: true })
  })
  return player.ended && request === latest ? playRecording(recordingUrl) : true
}

export function stopAudio() {
  latest++
  player.pause()
}
