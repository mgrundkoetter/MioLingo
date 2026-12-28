import { hash } from '../../tools/audio/hash.mjs'

const VOICES = ['lucia', 'mateo', 'carmen', 'javier']

/** Spricht im Dialog die Rolle des Lernenden. */
export const other = (voice) => (voice === 'lucia' ? 'mateo' : 'lucia')

/** Hängt nur an der ID, damit neue Inhalte keine alten Clips ändern. */
export const voiceOf = (id) => VOICES[hash(`${id}.`) % VOICES.length]
