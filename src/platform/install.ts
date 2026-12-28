export const isInstalled = () => window.matchMedia('(display-mode: standalone)').matches

const isIPhone = () => /iPhone/.test(navigator.userAgent)

/** Adresse einer anderen App. Installierte Apps auf dem iPhone würden sie im eigenen Fenster öffnen, `x-safari-` führt zu Safari (ab iOS 17). */
export const browserUrl = (path: string) => (isIPhone() && isInstalled() ? 'x-safari-' : '') + location.origin + path

/** Wahr auf iPhones, wenn die Seite im Browser statt als App läuft. */
export const needsInstall = () => isIPhone() && !isInstalled()
