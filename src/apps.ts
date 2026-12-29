import type app from '#sprache/app.json'

export type AppInfo = typeof app

/** Hier liegt die Startseite, die Sprachen liegen darunter. */
export const START = '/MioLingo/'

export const apps = Object.values(import.meta.glob<AppInfo>('../sprachen/*/app.json', { eager: true, import: 'default' })).sort((a, b) => a.language.localeCompare(b.language))
