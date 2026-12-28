import type { ReactNode } from 'react'
import { corners, turns } from '../../src/ui/motif'

// Zementfliesen, wie sie in vielen französischen Küchen und Hausfluren liegen.
// Jede misst 100 x 100 und setzt sich in der Nachbarfliese fort.

export const MOTIFS: ReactNode[] = [
  // Vierpass mit Lilienblättern
  <>
    <path d="M50 4C64 4 72 15 70 30C85 28 96 36 96 50C96 64 85 72 70 70C72 85 64 96 50 96C36 96 28 85 30 70C15 72 4 64 4 50C4 36 15 28 30 30C28 15 36 4 50 4Z" className="main" />
    <g className="accent">{turns(4, () => <path d="M50 44C41 34 43 21 50 12C57 21 59 34 50 44Z" />)}</g>
    <g className="coral">{turns(4, () => <path d="M50 50C46 42 46 38 50 34C54 38 54 42 50 50Z" />, 45)}</g>
    <circle cx="50" cy="50" r="5" className="ground" />
    {corners(16, 'second')}
    {corners(7, 'main')}
  </>,

  // Würfel, die räumlich wirken
  <>
    <path d="M50 0L100 25L50 50L0 25Z" className="accent" />
    <path d="M0 25L50 50V100L0 75Z" className="main" />
    <path d="M100 25L50 50V100L100 75Z" className="second" />
    <path d="M0 0H50L0 25ZM0 75L50 100H0Z" className="coral" />
    <path d="M100 0H50L100 25ZM100 75L50 100H100Z" className="coral" />
  </>,

  // Fächer aus dem Art déco
  <>
    {[0, 100].map((x) => (
      <g key={x}>
        <circle cx={x} cy="50" r="50" className="main" />
        <circle cx={x} cy="50" r="39" className="ground" />
        <circle cx={x} cy="50" r="30" className="accent" />
        <circle cx={x} cy="50" r="17" className="main" />
        <circle cx={x} cy="50" r="7" className="coral" />
      </g>
    ))}
    {[0, 100].map((y) => (
      <path key={y} d={`M50 ${y - 24}L66 ${y}L50 ${y + 24}L34 ${y}Z`} className="coral" />
    ))}
  </>,

  // Stern mit acht Blättern
  <>
    <g className="main">{turns(8, () => <path d="M50 50C38 34 40 16 50 3C60 16 62 34 50 50Z" />)}</g>
    <g className="second">{turns(8, () => <path d="M50 42C46 34 47 26 50 18C53 26 54 34 50 42Z" />)}</g>
    <circle cx="50" cy="50" r="10" className="accent" />
    {corners(20, 'coral')}
    {corners(10, 'ground')}
  </>,

  // Wellenband
  <>
    <path d="M0 0H100V12H0ZM0 88H100V100H0Z" className="main" />
    <path d="M0 17H100V22H0ZM0 78H100V83H0Z" className="accent" />
    <path d="M0 50C0 36 11 28 25 28C39 28 50 36 50 50C50 64 61 72 75 72C89 72 100 64 100 50H86C86 56 82 59 75 59C68 59 64 56 64 50C64 36 53 28 39 28H25C11 28 0 36 0 50Z" className="coral" />
    <circle cx="25" cy="54" r="9" className="main" />
    <circle cx="75" cy="44" r="9" className="main" />
  </>,
]
