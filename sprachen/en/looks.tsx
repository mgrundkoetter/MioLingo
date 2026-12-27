import { BUST, type Look } from '../../src/ui/look'

// Der Kopf sitzt bei allen gleich, siehe Figure.tsx. Haare und Kleidung machen die Person aus.

export const LOOKS: Record<string, Look> = {
  // Zwei Zöpfe mit gelben Gummis, Schuluniform
  ruby: {
    ground: 'sky',
    skin: 'deep',
    back: (
      <>
        <circle cx="22" cy="27" r="14" className="dark" />
        <circle cx="78" cy="27" r="14" className="dark" />
        <path d="M27 50C23 27 34 17 50 17C66 17 77 27 73 50Z" className="dark" />
      </>
    ),
    clothes: (
      <>
        <path d={BUST} className="leaf" />
        <path d="M39 74L50 90L61 74L65 77L55 97H45L35 77Z" className="paper" />
        <path d="M47 84H53L56 101H44Z" className="coral" />
      </>
    ),
    front: (
      <>
        <path d="M27 47C25 28 36 19 50 19C64 19 75 28 73 47C70 38 66 32 51 28L50 24L49 28C34 32 30 38 27 47Z" className="dark" />
        <circle cx="31" cy="31" r="4" className="accent" />
        <circle cx="69" cy="31" r="4" className="accent" />
      </>
    ),
    cheeks: true,
  },

  // Blonder Wuschelkopf mit Kapuzenpulli
  ben: {
    ground: 'accent',
    skin: 'light',
    back: <path d="M22 101C18 76 34 68 50 68C66 68 82 76 78 101Z" className="shadow" />,
    clothes: (
      <>
        <path d={BUST} className="brand" />
        <path d="M33 77C38 88 62 88 67 77L60 73H40Z" className="shadow" />
        <path d="M43 84V95M57 84V95" className="cord" />
      </>
    ),
    front: (
      <>
        <path d="M27 47C21 36 25 25 33 22C38 13 49 12 55 15C64 11 75 19 74 28C79 34 77 41 73 47C72 41 71 37 68 34C60 38 53 36 49 31C45 36 37 38 33 35C30 38 28 42 27 47Z" className="blond" />
        <g className="freckles">
          {[35, 38.5, 61.5, 65].map((x, i) => (
            <circle key={x} cx={x} cy={i % 3 ? 56.5 : 54.5} r=".9" />
          ))}
        </g>
      </>
    ),
  },

  // Seitenscheitel, Schnurrbart, Krawatte
  khan: {
    ground: 'coral',
    skin: 'tan',
    clothes: (
      <>
        <path d={BUST} className="brand" />
        <path d="M38 74L50 92L62 74L66 77L56 101H44L34 77Z" className="paper" />
        <path d="M47 83H53L57 101H43Z" className="accent" />
      </>
    ),
    front: (
      <>
        <path d="M28 46C24 27 34 16 47 16C62 13 76 24 72 46C71 40 69 35 66 31C55 33 45 30 39 25C38 31 31 35 28 46Z" className="dark" />
        <path d="M38 60C41 55 47 55 50 57.5C53 55 59 55 62 60C57 61 53 60 50 59.5C47 60 43 61 38 60Z" className="dark" />
      </>
    ),
  },

  // Graue Locken, Brille, Perlenkette
  rose: {
    ground: 'leaf',
    skin: 'light',
    back: (
      <g className="grey">
        {[
          [27, 42],
          [73, 42],
          [24, 54],
          [76, 54],
          [32, 29],
          [68, 29],
          [50, 22],
        ].map(([x, y]) => (
          <circle key={`${x} ${y}`} cx={x} cy={y} r="11" />
        ))}
      </g>
    ),
    clothes: (
      <>
        <path d={BUST} className="coral" />
        <path d="M39 74C41 87 59 87 61 74L57 72H43Z" className="skin" />
        <g className="paper">
          {[
            [37, 78],
            [41, 83.5],
            [47, 86.5],
            [53, 86.5],
            [59, 83.5],
            [63, 78],
          ].map(([x, y]) => (
            <circle key={x} cx={x} cy={y} r="2.6" />
          ))}
        </g>
      </>
    ),
    front: (
      <>
        <g className="grey">
          {[
            [35, 29],
            [44, 24],
            [54, 23.5],
            [64, 28],
          ].map(([x, y]) => (
            <circle key={x} cx={x} cy={y} r="8" />
          ))}
        </g>
        <g className="glasses">
          <circle cx="41" cy="47" r="7.5" />
          <circle cx="59" cy="47" r="7.5" />
          <path d="M48.5 46C49.5 45 50.5 45 51.5 46" />
        </g>
      </>
    ),
    cheeks: true,
  },
}
