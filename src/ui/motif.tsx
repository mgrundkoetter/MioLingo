import type { ReactNode } from 'react'

// Hilfen für Motive von 100 x 100.

export const turns = (count: number, draw: (angle: number) => ReactNode, offset = 0) =>
  Array.from({ length: count }, (_, i) => <g key={i} transform={`rotate(${offset + (i * 360) / count} 50 50)`}>{draw(i)}</g>)

export const corners = (radius: number, className: string) =>
  [0, 100].flatMap((x) => [0, 100].map((y) => <circle key={`${x}${y}`} cx={x} cy={y} r={radius} className={className} />))
