export const isInstalled = () => window.matchMedia('(display-mode: standalone)').matches

/** Wahr auf iPhones, wenn die Seite im Browser statt als App läuft. */
export const needsInstall = () => /iPhone/.test(navigator.userAgent) && !isInstalled()
