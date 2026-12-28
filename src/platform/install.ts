export const isInstalled = () => window.matchMedia('(display-mode: standalone)').matches

/** Das iPad gibt sich als Mac aus, hat aber einen Touchscreen. */
export const isApple = () => /iPhone|iPad/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1)

/** Adresse einer anderen App. Installierte Apps auf iPhone und iPad würden sie im eigenen Fenster öffnen, `x-safari-` führt zu Safari (ab iOS 17). */
export const browserUrl = (path: string) => (isApple() && isInstalled() ? 'x-safari-' : '') + location.origin + path

/** Wahr auf iPhone und iPad, wenn die Seite im Browser statt als App läuft. */
export const needsInstall = () => isApple() && !isInstalled()
