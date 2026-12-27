import { hash } from '../../tools/audio/hash.mjs'

/** Spricht im Dialog die Rolle des Lernenden. */
export const other = (voice) => (voice === 'marco' ? 'giulia' : 'marco')

/** Hängt nur an der ID, damit neue Inhalte keine alten Clips ändern. */
export const voiceOf = (id) => {
  if (hash(id) % 2) return 'marco'
  return hash(`${id}.`) % 4 < 2 ? 'giulia' : 'sofia'
}
