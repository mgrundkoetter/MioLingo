import type { ReactNode } from 'react'
import { units, type Unit } from '../content'
import type { Progress } from '../core/progress'

// Jede Fliese misst 100 x 100. Die Muster sind an den Kanten symmetrisch und
// setzen sich deshalb in der Nachbarfliese fort. Farben: siehe .maiolica in app.css.

const LEAF = 'M0 0C10 -13 26 -13 36 0C26 13 10 13 0 0Z'
const LEMON = 'M20 50C24 47 28 31 50 31C72 31 76 47 80 50C76 53 72 69 50 69C28 69 24 53 20 50Z'

const turns = (count: number, draw: (angle: number) => ReactNode, offset = 0) =>
  Array.from({ length: count }, (_, i) => <g key={i} transform={`rotate(${offset + (i * 360) / count} 50 50)`}>{draw(i)}</g>)

const corners = (radius: number, className: string) =>
  [0, 100].flatMap((x) => [0, 100].map((y) => <circle key={`${x}${y}`} cx={x} cy={y} r={radius} className={className} />))

const leaf = (scale: number, start = 0) => <path d={LEAF} transform={`translate(${50 + start} 50) scale(${scale})`} />

const MOTIFS: ReactNode[] = [
  // Stern
  <>
    {corners(30, 'main')}
    {corners(20, 'second')}
    {corners(9, 'accent')}
    <g className="main">{turns(2, () => <rect x="27" y="27" width="46" height="46" />).map((g, i) => <g key={i} transform={`rotate(${i * 45} 50 50)`}>{g}</g>)}</g>
    <circle cx="50" cy="50" r="17" className="ground" />
    <g className="accent">{turns(8, () => leaf(0.42))}</g>
    <circle cx="50" cy="50" r="4" className="main" />
  </>,

  // Zitrone
  <>
    {corners(24, 'main')}
    {corners(13, 'accent')}
    <g className="leaf">
      <path d={LEAF} transform="translate(58 38) rotate(-68) scale(.95)" />
      <path d={LEAF} transform="translate(60 38) rotate(-8) scale(.95)" />
      <path d={LEAF} transform="translate(42 64) rotate(112) scale(.95)" />
      <path d={LEAF} transform="translate(40 64) rotate(172) scale(.95)" />
    </g>
    <path d={LEMON} transform="rotate(-38 50 50)" className="accent" />
    <path d="M36 57C40 49 48 42 57 39" className="line" />
  </>,

  // Blüte
  <>
    <g className="leaf">{turns(4, () => leaf(1.3, 6))}</g>
    <g className="main">{turns(4, () => leaf(1.75, 4), 45)}</g>
    <g className="second">{turns(4, () => leaf(0.8, 16), 45)}</g>
    <circle cx="50" cy="50" r="12" className="coral" />
    <circle cx="50" cy="50" r="5" className="accent" />
    {corners(10, 'coral')}
  </>,

  // Sonne
  <>
    <g className="second">{turns(4, () => <circle cx="100" cy="50" r="17" />)}</g>
    <g className="main">{turns(4, () => <circle cx="100" cy="50" r="9" />)}</g>
    <g className="accent">{turns(12, () => <path d="M44 28L50 9L56 28Z" />)}</g>
    <circle cx="50" cy="50" r="25" className="main" />
    <circle cx="50" cy="50" r="19" className="accent" />
    <g className="coral">{turns(6, () => leaf(0.4))}</g>
    {corners(12, 'main')}
  </>,

  // Welle
  <>
    {[
      [50, 50],
      [0, 100],
      [100, 100],
    ].map(([x, y]) => (
      <g key={x}>
        <circle cx={x} cy={y} r="50" className="main" />
        <circle cx={x} cy={y} r="42" className="ground" />
        <circle cx={x} cy={y} r="32" className="second" />
        <circle cx={x} cy={y} r="20" className="accent" />
        <circle cx={x} cy={y} r="8" className="main" />
      </g>
    ))}
  </>,

  // Windrad
  <>
    <g className="main">{turns(4, () => <path d="M50 50L50 0L100 0Z" />)}</g>
    <g className="second">{turns(4, () => <path d="M50 50L50 0L22 22Z" />)}</g>
    <circle cx="50" cy="50" r="15" className="accent" />
    <circle cx="50" cy="50" r="6" className="coral" />
  </>,

  // Olivenzweig
  <>
    {corners(16, 'second')}
    <path d="M14 86L86 14" className="stem" />
    <g className="leaf">
      {[24, 42, 60].map((p) => (
        <g key={p}>
          <path d={LEAF} transform={`translate(${p} ${100 - p}) rotate(-88) scale(.95)`} />
          <path d={LEAF} transform={`translate(${p} ${100 - p}) rotate(-2) scale(.95)`} />
        </g>
      ))}
      <path d={LEAF} transform="translate(72 28) rotate(-45) scale(.8)" />
    </g>
    <circle cx="33" cy="52" r="7" className="main" />
    <circle cx="66" cy="54" r="7" className="main" />
    <circle cx="50" cy="69" r="7" className="coral" />
  </>,

  // Raute
  <>
    <path d="M50 0L100 50L50 100L0 50Z" className="main" />
    <path d="M50 14L86 50L50 86L14 50Z" className="ground" />
    <path d="M50 24L76 50L50 76L24 50Z" className="coral" />
    <g className="accent">{turns(4, () => leaf(0.6))}</g>
    <circle cx="50" cy="50" r="5" className="main" />
    {corners(22, 'accent')}
    {corners(11, 'main')}
  </>,
]

type TileProps = { motif: number; painted?: boolean; inverse?: boolean; palette?: string; className?: string }

export function Tile({ motif, painted = true, inverse = false, palette = '', className = '' }: TileProps) {
  return (
    <svg viewBox="0 0 100 100" aria-hidden="true" className={`maiolica ${painted ? '' : 'blank'} ${inverse ? 'inverse' : ''} ${palette} ${className}`}>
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

/** Die Fliesen einer Einheit, bemalt sind die abgeschlossenen Lektionen. */
export function Panel({ unit, progress, fresh }: { unit: Unit; progress: Progress; fresh?: string }) {
  return (
    <div className="panel">
      {unit.lessons.map((lesson) => (
        <LessonTile
          key={lesson.id}
          unitId={unit.id}
          number={lesson.number}
          painted={!!progress.lessons[lesson.id]}
          className={lesson.id === fresh ? 'fresh' : ''}
        />
      ))}
    </div>
  )
}

export const Frieze = () => (
  <div className="frieze">
    {Array.from({ length: 14 }, (_, i) => (
      <Tile key={i} motif={0} inverse={i % 2 === 1} />
    ))}
  </div>
)
