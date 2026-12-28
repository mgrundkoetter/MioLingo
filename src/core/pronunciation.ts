export type SpokenWord = { word: string; score: number }
export type Rating = 'clear' | 'unclear' | 'missed'

/** Im Französischen steht vor ? und ! ein Leerzeichen, gesprochen wird dort nichts. */
export const spokenWords = (text: string) => text.replace(/\s+(?=[?!:;])/g, '').split(/\s+/)

/**
 * `score` sagt, wie viel schlechter das erwartete Wort zur Aufnahme passt als das wahrscheinlichste, 0 ist perfekt.
 * Gemessen an 190 richtigen Sätzen: 98 % der Wörter liegen über -3, 99,8 % über -5.
 */
export function rate(score: number): Rating {
  if (score >= -3) return 'clear'
  return score >= -5 ? 'unclear' : 'missed'
}

/** Darunter ist nur Rauschen zu hören, Sprache liegt weit darüber. */
const SILENCE = 0.01

/** Lautstärke der lautesten Zehntelsekunde bei 16 kHz. */
export function isSilent(audio: Float32Array): boolean {
  const size = 1600
  for (let start = 0; start < audio.length; start += size) {
    const part = audio.subarray(start, start + size)
    if (Math.sqrt(part.reduce((sum, x) => sum + x * x, 0) / part.length) > SILENCE) return false
  }
  return true
}

/** Ein Hinweis zur Aufnahme, bewusst ohne „falsch“, denn auch das Modell kann sich verhören. */
export function hint(words: SpokenWord[]): string {
  if (!words.length) return 'Ich habe nichts gehört.'
  const weak = words.filter((w) => rate(w.score) !== 'clear')
  if (!weak.length) return 'Gut verstanden!'
  if (weak.length * 2 > words.length) return 'Das klang anders als der Satz. Hör ihn dir noch einmal an.'
  return `Achte noch auf: ${weak.map((w) => w.word.replace(/[.,!?]+$/, '')).join(', ')}`
}
