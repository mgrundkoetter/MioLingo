import { language } from '../language'
import { setAudioSession } from './audio'

export const canRecord = () => !!navigator.mediaDevices?.getUserMedia && 'MediaRecorder' in window

const KEY = `${language.storage}.mikrofon`

/** Bleibt das Mikrofon zwischen den Aufnahmen einer Sitzung an, fragt iOS nicht jedes Mal neu. */
export const isMicKept = () => localStorage.getItem(KEY) === 'an'

export function keepMic(on: boolean) {
  if (on) localStorage.setItem(KEY, 'an')
  else localStorage.removeItem(KEY)
}

let open: MediaStream | undefined

const isUsable = (stream: MediaStream) => stream.getTracks().every((t) => t.readyState === 'live' && !t.muted)

async function openMic(): Promise<MediaStream> {
  if (open && isUsable(open)) return open
  releaseMic()
  setAudioSession('play-and-record')
  try {
    // Mit Echounterdrückung spielt iOS alles leiser ab, solange das Mikrofon an ist.
    open = await navigator.mediaDevices.getUserMedia({ audio: isMicKept() ? { echoCancellation: false } : true })
    return open
  } catch (error) {
    setAudioSession('playback')
    throw error
  }
}

/** Schaltet das Mikrofon aus. Safari leitet Ton sonst leise über die Hörmuschel. */
export function releaseMic() {
  if (!open) return
  for (const track of open.getTracks()) track.stop()
  open = undefined
  setAudioSession('playback')
}

export type Recording = {
  /** Beendet die Aufnahme und liefert eine Objekt-URL. */
  stop: () => Promise<string>
  cancel: () => void
}

export async function startRecording(): Promise<Recording> {
  const recorder = new MediaRecorder(await openMic())
  const chunks: Blob[] = []
  recorder.ondataavailable = (e) => chunks.push(e.data)
  const finish = () => {
    if (!isMicKept()) releaseMic()
  }
  recorder.start()

  return {
    stop: () =>
      new Promise((resolve) => {
        recorder.onstop = () => {
          finish()
          resolve(URL.createObjectURL(new Blob(chunks, { type: recorder.mimeType })))
        }
        recorder.stop()
      }),
    cancel: () => {
      if (recorder.state !== 'inactive') recorder.stop()
      finish()
    },
  }
}
