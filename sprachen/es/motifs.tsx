import type { ReactNode } from 'react'
import { corners, turns } from '../../src/ui/motif'

// Azulejos nach andalusischen Vorbildern, von der Alhambra bis zu den Hauswänden in Sevilla.
// Jede misst 100 x 100 und setzt sich in der Nachbarfliese fort.

export const MOTIFS: ReactNode[] = [
  // Achtzackiger Stern
  <>
    <g className="main">
      <path d="M17 17H83V83H17Z" />
      <path d="M17 17H83V83H17Z" transform="rotate(45 50 50)" />
    </g>
    <g className="ground">
      <path d="M26 26H74V74H26Z" />
      <path d="M26 26H74V74H26Z" transform="rotate(45 50 50)" />
    </g>
    <g className="second">{turns(8, () => <path d="M50 50L43 34L50 20L57 34Z" />)}</g>
    <circle cx="50" cy="50" r="8" className="accent" />
    {corners(15, 'accent')}
  </>,

  // Diagonal geteilte Fliese, wie an den Häusern in Valencia
  <>
    <path d="M0 0H50L0 50ZM50 50H100L50 100ZM50 0H100L50 50ZM0 50H50L0 100Z" className="main" />
    <path d="M50 50L100 0V50ZM0 100L50 50V100Z" className="accent" />
    <path d="M0 50L50 0V50ZM50 100L100 50V100Z" className="second" />
  </>,

  // Blüte mit spitzen Blättern
  <>
    <g className="second">{turns(4, () => <path d="M50 50C36 36 36 18 50 2C64 18 64 36 50 50Z" />)}</g>
    <g className="coral">{turns(4, () => <path d="M50 50C42 40 42 28 50 17C58 28 58 40 50 50Z" />, 45)}</g>
    <g className="ground">{turns(4, () => <path d="M50 40C45 32 45 24 50 15C55 24 55 32 50 40Z" />)}</g>
    <circle cx="50" cy="50" r="9" className="accent" />
    {corners(24, 'main')}
    {corners(13, 'accent')}
  </>,

  // Windrad der Alhambra
  <>
    <g className="main">{turns(4, () => <path d="M50 50C50 32 36 28 34 12C48 -2 72 10 72 30C72 42 62 50 50 50Z" />)}</g>
    <g className="accent">{turns(4, () => <circle cx="56" cy="23" r="6" />)}</g>
    <circle cx="50" cy="50" r="7" className="ground" />
    {corners(12, 'coral')}
  </>,

  // Flechtband
  <>
    <path d="M0 0H100V9H0ZM0 91H100V100H0Z" className="second" />
    <path d="M50 14L86 50L50 86L14 50ZM50 28L28 50L50 72L72 50Z" fillRule="evenodd" className="main" />
    {[0, 100].map((x) => (
      <path key={x} d={`M${x} 14L${x + 36} 50L${x} 86L${x - 36} 50ZM${x} 28L${x - 22} 50L${x} 72L${x + 22} 50Z`} fillRule="evenodd" className="coral" />
    ))}
    <path d="M50 40L60 50L50 60L40 50Z" className="accent" />
    {[0, 100].map((x) => (
      <path key={x} d={`M${x} 40L${x + 10} 50L${x} 60L${x - 10} 50Z`} className="accent" />
    ))}
  </>,
]
