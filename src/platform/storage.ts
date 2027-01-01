import { units } from '../content'
import { language } from '../language'
import { keepTiles } from '../core/picture'
import { emptyProgress, parseProgress, type Progress } from '../core/progress'

const KEY = `${language.storage}.progress`

export function loadProgress(): Progress {
  const json = localStorage.getItem(KEY)
  if (!json) return emptyProgress()
  try {
    return keepTiles(units, parseProgress(json))
  } catch {
    localStorage.setItem(`${KEY}.defekt`, json)
    return emptyProgress()
  }
}

/** Lernstand einer beliebigen Sprache. Was sich nicht lesen lässt, zählt als leer. */
export function storedProgress(storage: string): Progress {
  try {
    return parseProgress(localStorage.getItem(`${storage}.progress`) ?? '')
  } catch {
    return emptyProgress()
  }
}

export function saveProgress(progress: Progress) {
  localStorage.setItem(KEY, JSON.stringify(progress))
}

/** Bittet den Browser, die Daten nicht von sich aus zu löschen. */
export function keepStorage() {
  void navigator.storage?.persist?.()
}

/** Auf dem iPhone über das Teilen-Menü, sonst als Download. */
/** Öffnet das Teilen-Menü, sonst lädt der Browser die Datei herunter. */
export async function saveJson(data: unknown, name: string) {
  const file = new File([JSON.stringify(data)], name, { type: 'application/json' })
  if (navigator.canShare?.({ files: [file] })) {
    await navigator.share({ files: [file] }).catch((error: unknown) => {
      if (!(error instanceof DOMException && error.name === 'AbortError')) throw error
    })
    return
  }
  const link = document.createElement('a')
  link.href = URL.createObjectURL(file)
  link.download = name
  link.click()
  setTimeout(() => URL.revokeObjectURL(link.href), 10_000)
}
