import { hash } from '../../tools/audio/hash.mjs'

const VOICES = ['lea', 'malik', 'laurent', 'henri']

/** Spricht im Dialog die Rolle des Lernenden. */
export const other = (voice) => (voice === 'lea' ? 'malik' : 'lea')

/** Hängt nur an der ID, damit neue Inhalte keine alten Clips ändern. */
export const voiceOf = (id) => VOICES[hash(`${id}.`) % VOICES.length]
