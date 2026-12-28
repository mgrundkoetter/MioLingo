import { language } from '../language'

/** Name und Stand der App, so wie sie im Fehlerformular stehen sollen. */
export const appVersion = `${language.name} ${__VERSION__}`

/** Das Formular liegt in .github/ISSUE_TEMPLATE, `version` ist dort die ID des Feldes. */
export const reportUrl = `https://github.com/mgrundkoetter/MioLingo/issues/new?${new URLSearchParams({ template: 'fehler.yml', version: appVersion })}`
