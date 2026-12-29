import { isSet, set } from './setting'

/** Auswahlfragen werten erst nach „Prüfen“, bis dahin lässt sich die Antwort ändern. */
export const isAnswerConfirmed = () => isSet('antworten', 'bestätigen')

export const confirmAnswers = (on: boolean) => set('antworten', on ? 'bestätigen' : 'aus')
