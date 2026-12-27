import { hash } from '../../tools/audio/hash.mjs'

const VOICES = ['ruby', 'ben', 'khan', 'rose']

/** Spricht im Dialog die Rolle des Lernenden. */
export const other = (voice) => (voice === 'ruby' ? 'ben' : 'ruby')

/** Hängt nur an der ID, damit neue Inhalte keine alten Clips ändern. */
export const voiceOf = (id) => VOICES[hash(`${id}.`) % VOICES.length]
