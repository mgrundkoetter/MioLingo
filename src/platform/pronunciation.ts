import { isSilent, type SpokenWord } from '../core/pronunciation'
import { isSet, set } from './setting'
import { storedSize } from './space'
import type { Request, Response } from './pronunciation.worker'

type Job = { resolve: (words: SpokenWord[]) => void; reject: (error: Error) => void; onProgress?: (percent: number) => void }
type Task = Request extends infer R ? (R extends { id: number } ? Omit<R, 'id'> : never) : never

let worker: Worker | undefined
let count = 0
const jobs = new Map<number, Job>()

/** Das Modell rechnet in einem eigenen Worker, damit die Oberfläche bedienbar bleibt. */
function start() {
  const created = new Worker(new URL('./pronunciation.worker.ts', import.meta.url), { type: 'module' })
  created.onmessage = ({ data }: MessageEvent<Response>) => {
    const job = jobs.get(data.id)
    if ('progress' in data) return job?.onProgress?.(data.progress)
    jobs.delete(data.id)
    if ('error' in data) job?.reject(new Error(data.error))
    else job?.resolve(data.words)
  }
  created.onerror = (event) => {
    for (const job of jobs.values()) job.reject(new Error(event.message || 'Worker abgebrochen'))
    jobs.clear()
    worker = undefined
  }
  return created
}

const ask = (task: Task, onProgress?: Job['onProgress']) =>
  new Promise<SpokenWord[]>((resolve, reject) => {
    const id = ++count
    jobs.set(id, { resolve, reject, onProgress })
    worker ??= start()
    worker.postMessage({ id, ...task })
  })

/** Lädt das Modell, beim ersten Mal rund 80 MB. */
export const loadPronunciation = (onProgress?: (percent: number) => void) => ask({ type: 'load' }, onProgress)

/** Bewertet eine Aufnahme Wort für Wort. Ohne hörbare Stimme ist das Ergebnis leer. */
export async function scorePronunciation(url: string, text: string): Promise<SpokenWord[]> {
  const file = await (await fetch(url)).arrayBuffer()
  const audio = (await new OfflineAudioContext(1, 1, 16_000).decodeAudioData(file)).getChannelData(0)
  return isSilent(audio) ? [] : ask({ type: 'score', audio, text })
}

const MODEL_STORE = 'transformers-cache'

/** Belegter Speicher in Bytes */
export const pronunciationSize = () => storedSize([MODEL_STORE])

export const isPronunciationOn = () => isSet('aussprache', 'an')

export async function turnPronunciationOn(onProgress: (percent: number) => void) {
  await loadPronunciation(onProgress)
  set('aussprache', 'an')
}

/** Gibt auch den Speicherplatz des Modells wieder frei. */
export async function turnPronunciationOff() {
  set('aussprache', 'aus')
  releasePronunciation()
  await caches.delete(MODEL_STORE)
}

/** Beendet den Worker, das Modell belegt sonst dauerhaft viel Arbeitsspeicher. */
export function releasePronunciation() {
  worker?.terminate()
  worker = undefined
  for (const job of jobs.values()) job.reject(new Error('abgebrochen'))
  jobs.clear()
}
