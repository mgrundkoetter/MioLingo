/** Prüfsumme je Audiodatei, erzeugt in vite.config.ts. */
declare module 'virtual:audio-versions' {
  const versions: Record<string, string>
  export default versions
}

/** Datum und Kürzel des Commits, gesetzt in vite.config.ts. */
declare const __VERSION__: string
