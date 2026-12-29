import { language } from '../language'

const key = (name: string) => `lingo.${name}`

/** Einstellungen für das Gerät gelten in allen Sprachen. Ältere Werte tragen noch das Kürzel der App. */
export const isSet = (name: string, value: string) => (localStorage.getItem(key(name)) ?? localStorage.getItem(`${language.storage}.${name}`)) === value

export const set = (name: string, value: string) => localStorage.setItem(key(name), value)
