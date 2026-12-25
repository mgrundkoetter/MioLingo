/** Prüfsumme je Audiodatei, erzeugt in vite.config.ts. */
declare module 'virtual:audio-versions' {
  const versions: Record<string, string>
  export default versions
}
