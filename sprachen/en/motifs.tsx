import type { ReactNode } from 'react'
import { corners, turns } from '../../src/ui/motif'

// Geometrische Bodenfliesen, wie sie in vielen britischen Hausfluren liegen.
// Jede misst 100 x 100 und setzt sich in der Nachbarfliese fort.

export const MOTIFS: ReactNode[] = [
  // Achtstern
  <>
    <g className="main">{turns(4, () => <path d="M0 0H50L25 25L0 50Z" />)}</g>
    <g className="coral">{turns(4, () => <path d="M50 0L64 32H36Z" />)}</g>
    <path d="M36 32H64L68 36V64L64 68H36L32 64V36Z" className="second" />
    <path d="M50 30L56 44L70 50L56 56L50 70L44 56L30 50L44 44Z" className="accent" />
    <circle cx="50" cy="50" r="5" className="main" />
  </>,

  // Schachbrett auf der Spitze
  <>
    <path d="M50 0L100 50L50 100L0 50Z" className="main" />
    <path d="M50 25L75 50L50 75L25 50Z" className="ground" />
    <path d="M50 36L64 50L50 64L36 50Z" className="coral" />
    <g className="accent">{turns(4, () => <path d="M0 0H18L0 18Z" />)}</g>
  </>,

  // Rosette
  <>
    {corners(28, 'main')}
    {corners(17, 'accent')}
    {corners(7, 'main')}
    <g className="coral">{turns(8, () => <path d="M50 50C42 36 44 24 50 16C56 24 58 36 50 50Z" />)}</g>
    <circle cx="50" cy="50" r="10" className="accent" />
    <circle cx="50" cy="50" r="4" className="main" />
  </>,

  // Windmühle
  <>
    <g className="main">{turns(4, () => <path d="M50 50V0H25Z" />)}</g>
    <g className="second">{turns(4, () => <path d="M50 50L50 0H75Z" />)}</g>
    <g className="coral">{turns(4, () => <path d="M0 0H25L12 25Z" />)}</g>
    <path d="M50 38L62 50L50 62L38 50Z" className="accent" />
  </>,

  // Band
  <>
    <path d="M0 0H100V18H0ZM0 82H100V100H0Z" className="main" />
    <path d="M0 24H100V29H0ZM0 71H100V76H0Z" className="coral" />
    {[0, 25, 50, 75].map((x) => (
      <path key={x} d={`M${x + 12.5} 36L${x + 25} 50L${x + 12.5} 64L${x} 50Z`} className="accent" />
    ))}
  </>,
]
