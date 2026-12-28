import { MOTIFS } from '#sprache/motifs'
import { units } from '../content'

type TileProps = { motif: number; painted?: boolean; inverse?: boolean; palette?: string; className?: string }

export function Tile({ motif, painted = true, inverse = false, palette = '', className = '' }: TileProps) {
  return (
    <svg viewBox="0 0 100 100" aria-hidden="true" className={`maiolica ${painted ? palette : 'blank'} ${inverse ? 'inverse' : ''} ${className}`}>
      <rect width="100" height="100" className="ground" />
      {MOTIFS[motif % MOTIFS.length]}
      <rect x=".5" y=".5" width="99" height="99" className="joint" />
    </svg>
  )
}

export const motifOf = (unitId: string) => units.findIndex((u) => u.id === unitId)

/** Sind alle Motive vergeben, beginnen sie in anderen Farben von vorn. */
const PALETTES = ['', 'warm', 'verde']

type LessonTileProps = { unitId: string; number: number; painted?: boolean; className?: string }

export const LessonTile = ({ unitId, number, ...rest }: LessonTileProps) => (
  <Tile motif={motifOf(unitId)} palette={PALETTES[Math.floor(motifOf(unitId) / MOTIFS.length) % PALETTES.length]} inverse={number % 2 === 0} {...rest} />
)

export const Frieze = () => (
  <div className="frieze">
    {Array.from({ length: 48 }, (_, i) => (
      <Tile key={i} motif={0} inverse={i % 2 === 1} />
    ))}
  </div>
)
