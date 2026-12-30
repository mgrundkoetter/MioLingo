import { language } from '../language'
import versions from 'virtual:audio-versions'
import { joinClips } from '../core/mp3'
import { audioStore, storeClips } from './clips'

// iOS gibt ein Audio-Element erst nach einer Berührung frei. Deshalb spielt
// ein einziges Element alles ab, und unlockAudio läuft beim Sitzungsstart.

const SILENCE =
  'data:audio/wav;base64,UklGRiYAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQIAAACAgA=='

const STORE = audioStore(language)

const player = new Audio()

/** Der Clip, der gerade zu hören ist */
let clip: string | undefined
const watchers = new Set<() => void>()

function setClip(id?: string) {
  clip = id
  watchers.forEach((notify) => notify())
}

for (const event of ['ended', 'pause']) player.addEventListener(event, () => setClip())

export const currentClip = () => clip
export function watchClip(notify: () => void) {
  watchers.add(notify)
  return () => void watchers.delete(notify)
}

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

async function updateAudio() {
  const store = await caches.open(STORE)
  const valid = new Set(Object.keys(versions).map((id) => new URL(urlOf(id), location.href).href))
  const outdated = (await store.keys()).filter((r) => !valid.has(r.url))
  await Promise.all(outdated.map((r) => store.delete(r)))
  await storeClips(STORE, [...valid])
}

let updating: Promise<void> | undefined

/** Hält alle Aufnahmen für die Nutzung ohne Internet bereit und räumt veraltete weg. Läuft höchstens einmal zur Zeit. */
export async function keepAudio() {
  if (!('caches' in window)) return
  updating ??= updateAudio().finally(() => (updating = undefined))
  await updating
}

/** Legt fest, wie iOS den Ton behandelt. „playback“ läuft auch bei gesperrtem Bildschirm und Stummschalter. */
export function setAudioSession(type: 'play-and-record' | 'playback') {
  const session = (navigator as { audioSession?: { type: string } }).audioSession
  if (session) session.type = type
}

export function unlockAudio() {
  player.src = SILENCE
  player.play().catch(() => {})
}

export const preloadAudio = (itemIds: string[]) => itemIds.forEach((id) => void source(id).catch(() => {}))

async function play(url: string | Promise<string>, { rate = 1, id }: { rate?: number; id?: string } = {}): Promise<boolean> {
  const request = ++latest
  try {
    const src = await url
    if (request !== latest) return true
    setClip()
    player.src = src
    player.defaultPlaybackRate = player.playbackRate = rate
    await player.play()
    if (request === latest) setClip(id)
    return true
  } catch (error) {
    // Ein neuer Abspielbefehl bricht den alten ab, das ist kein Fehler.
    return error instanceof DOMException && error.name === 'AbortError'
  }
}

/** Liefert false, wenn der Ton nicht abgespielt werden konnte. */
export const playAudio = (itemId: string, slow = false) => play(source(itemId), { rate: slow ? 0.65 : 1, id: itemId })

export const playRecording = (url: string) => play(url)

export type Playback = 'done' | 'stopped' | 'failed'

/** Spielt mehrere Aufnahmen nacheinander. Bricht ab, sobald etwas anderes startet oder der Ton fehlt. */
async function playInOrder(clips: { url: () => string | Promise<string>; id?: string }[], onStart?: (index: number) => void): Promise<Playback> {
  for (const [i, { url, id }] of clips.entries()) {
    onStart?.(i)
    const request = latest + 1
    const audible = await play(url(), { id })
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
    itemIds.map((id) => ({ id, url: () => source(id) })),
    onStart,
  )

/** Spielt das Original und direkt danach die eigene Aufnahme. */
export const playComparison = (itemId: string, recordingUrl: string) => playInOrder([{ url: () => source(itemId) }, { url: () => recordingUrl }])

export function stopAudio() {
  latest++
  player.pause()
}

export type Joined = { url: string; starts: number[] }

/** Verbindet mehrere Clips zu einer Tondatei. */
export async function joinAudio(itemIds: string[]): Promise<Joined> {
  const files = await Promise.all(itemIds.map(async (id) => new Uint8Array(await (await fetchAudio(id)).arrayBuffer())))
  const { parts, starts } = joinClips(files)
  return { url: URL.createObjectURL(new Blob(parts as BlobPart[], { type: 'audio/mpeg' })), starts }
}

/** Spielt ein verbundenes Stück und zeigt es auf dem Sperrbildschirm an. */
export function playJoined(piece: Promise<Joined>, { title, album, picture }: { title: string; album: string; picture?: string }) {
  setAudioSession('playback')
  if ('mediaSession' in navigator) navigator.mediaSession.metadata = new MediaMetadata({ title, album, artist: language.name, artwork: picture ? [{ src: picture, sizes: '512x512', type: 'image/png' }] : [] })
  return play(piece.then(({ url }) => url))
}

/** Nimmt Titel und Bild vom Sperrbildschirm. */
export function clearPlayer() {
  if ('mediaSession' in navigator) navigator.mediaSession.metadata = null
}

export const pausePlayer = () => player.pause()
export const resumePlayer = () =>
  player.play().then(
    () => true,
    () => false,
  )
export const playerTime = () => player.currentTime
export function seekPlayer(seconds: number) {
  player.currentTime = seconds
  void resumePlayer()
}

export function onPlayer(type: 'play' | 'pause' | 'ended' | 'timeupdate', handler: () => void) {
  player.addEventListener(type, handler)
  return () => player.removeEventListener(type, handler)
}

/** Belegt die Tasten auf Sperrbildschirm und Kopfhörer. Liefert eine Funktion zum Freigeben. */
export function controlPlayer({ next, previous }: { next?: () => void; previous: () => void }) {
  if (!('mediaSession' in navigator)) return () => {}
  const session = navigator.mediaSession
  session.setActionHandler('nexttrack', next ?? null)
  session.setActionHandler('previoustrack', previous)
  return () => {
    session.setActionHandler('nexttrack', null)
    session.setActionHandler('previoustrack', null)
  }
}
