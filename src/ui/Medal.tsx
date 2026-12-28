import { nextTier, type Tier } from '../core/sprint'
import { Tile } from './Tile'

/** Fliese in der Farbe der Stufe, ohne Stufe bleibt sie blass. */
export const Medal = ({ tier, className = '' }: { tier?: Tier; className?: string }) => (
  <Tile motif={0} painted={!!tier} palette={tier?.id} className={`medal ${className}`} />
)

export function toNextTier(pairs: number) {
  const next = nextTier(pairs)
  if (!next) return 'Höher geht es nicht.'
  const missing = next.pairs - pairs
  return `Noch ${missing === 1 ? 'ein Paar' : `${missing} Paare`} bis ${next.name}.`
}
