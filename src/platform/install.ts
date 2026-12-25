/** Wahr auf iPhones, wenn die Seite im Browser statt als App läuft. */
export function needsInstall() {
  return /iPhone/.test(navigator.userAgent) && !window.matchMedia('(display-mode: standalone)').matches
}
