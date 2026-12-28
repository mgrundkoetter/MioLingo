import { language } from '../language'

const KEY = `${language.storage}.antworten`

/** Auswahlfragen werten erst nach „Prüfen“, bis dahin lässt sich die Antwort ändern. */
export const isAnswerConfirmed = () => localStorage.getItem(KEY) === 'bestätigen'

export function confirmAnswers(on: boolean) {
  if (on) localStorage.setItem(KEY, 'bestätigen')
  else localStorage.removeItem(KEY)
}
