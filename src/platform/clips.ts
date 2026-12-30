import type { AppInfo } from '../apps'

export const audioStore = ({ storage }: Pick<AppInfo, 'storage'>) => `${storage}-audio`

const PARALLEL = 8
const CLIP_LIMIT = 30_000

/** Legt fehlende Aufnahmen auf dem Gerät ab. Reißt die Verbindung ab, endet das Laden, und der nächste Aufruf macht dort weiter. */
export async function storeClips(name: string, urls: string[]) {
  const store = await caches.open(name)
  const present = new Set((await store.keys()).map((r) => r.url))
  const missing = urls.filter((url) => !present.has(url))
  const load = async () => {
    for (let url = missing.shift(); url; url = missing.shift()) {
      const response = await fetch(url, { signal: AbortSignal.timeout(CLIP_LIMIT) })
      if (response.ok) await store.put(url, response)
    }
  }
  await Promise.all(Array.from({ length: PARALLEL }, load)).finally(() => (missing.length = 0))
}
