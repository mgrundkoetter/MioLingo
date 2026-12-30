/** `Content-Length` erspart das Lesen der Datei, nennt bei komprimierter Übertragung aber die kleinere Größe. */
async function sizeOf(response: Response) {
  const length = response.headers.get('Content-Length')
  return length && !response.headers.has('Content-Encoding') ? Number(length) : (await response.blob()).size
}

/** Belegter Speicher in Bytes */
export async function storedSize(cacheNames: string[]) {
  const stores = await Promise.all(cacheNames.map((name) => caches.open(name)))
  const files = (await Promise.all(stores.map((store) => store.matchAll()))).flat()
  return (await Promise.all(files.map(sizeOf))).reduce((a, b) => a + b, 0)
}
