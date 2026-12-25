export const canRecord = () => !!navigator.mediaDevices?.getUserMedia && 'MediaRecorder' in window

/** Safari leitet Ton sonst nach einer Aufnahme leise über die Hörmuschel. */
function setAudioSession(type: 'play-and-record' | 'playback') {
  const session = (navigator as { audioSession?: { type: string } }).audioSession
  if (session) session.type = type
}

export type Recording = {
  /** Beendet die Aufnahme und liefert eine Objekt-URL. */
  stop: () => Promise<string>
  cancel: () => void
}

export async function startRecording(): Promise<Recording> {
  setAudioSession('play-and-record')
  let stream: MediaStream
  try {
    stream = await navigator.mediaDevices.getUserMedia({ audio: true })
  } catch (error) {
    setAudioSession('playback')
    throw error
  }

  const recorder = new MediaRecorder(stream)
  const chunks: Blob[] = []
  recorder.ondataavailable = (e) => chunks.push(e.data)
  const release = () => {
    for (const track of stream.getTracks()) track.stop()
    setAudioSession('playback')
  }
  recorder.start()

  return {
    stop: () =>
      new Promise((resolve) => {
        recorder.onstop = () => {
          release()
          resolve(URL.createObjectURL(new Blob(chunks, { type: recorder.mimeType })))
        }
        recorder.stop()
      }),
    cancel: () => {
      if (recorder.state !== 'inactive') recorder.stop()
      release()
    },
  }
}
