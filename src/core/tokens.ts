const PUNCTUATION = /[.,!?¡¿;:…"“”„«»]/g

const clean = (text: string) => text.normalize('NFC').replace(/[’‘`´]/g, "'").replace(PUNCTUATION, ' ')

/** Wörter eines Satzes ohne Satzzeichen, Apostrophe bleiben erhalten. */
export const tokens = (text: string) => clean(text).split(/\s+/).filter(Boolean)
