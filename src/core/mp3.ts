/** Alle Clips sind MPEG-2 Layer 3, 24 kHz, mono, konstant 48 kbit/s. Jeder Frame hat 144 Byte. */
const FRAME = 144
const HEADER = [0xff, 0xf3, 0x64, 0xc0]

/** Der Info-Frame am Anfang jeder Datei hat 64 kbit/s und ist deshalb länger. */
const INFO_FRAME = 192

export const BYTES_PER_SECOND = 6000

const PAUSE_FRAMES = 25

/** Ein Frame ohne Audiodaten klingt still. */
const pause = () => {
  const bytes = new Uint8Array(PAUSE_FRAMES * FRAME)
  for (let at = 0; at < bytes.length; at += FRAME) bytes.set(HEADER, at)
  return bytes
}

/** Entfernt ID3-Kopf und Info-Frame. Dessen Längenangabe gälte sonst für das ganze Stück. */
export function audioFrames(file: Uint8Array): Uint8Array {
  let at = 0
  if (String.fromCharCode(...file.subarray(0, 3)) === 'ID3') {
    at = 10 + file.subarray(6, 10).reduce((size, byte) => size * 128 + byte, 0)
  }
  const first = String.fromCharCode(...file.subarray(at, at + INFO_FRAME))
  return file.subarray(first.includes('Info') || first.includes('Xing') ? at + INFO_FRAME : at)
}

/** Verbindet Clips mit kurzen Pausen und nennt den Beginn jedes Clips in Sekunden. */
export function joinClips(files: Uint8Array[]): { parts: Uint8Array[]; starts: number[] } {
  const parts: Uint8Array[] = []
  const starts: number[] = []
  let length = 0
  for (const file of files) {
    starts.push(length / BYTES_PER_SECOND)
    for (const part of [audioFrames(file), pause()]) {
      parts.push(part)
      length += part.length
    }
  }
  return { parts, starts }
}
