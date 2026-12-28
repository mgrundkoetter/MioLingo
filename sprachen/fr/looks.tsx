import { BUST, type Look } from '../../src/ui/look'

// Der Kopf sitzt bei allen gleich, siehe Figure.tsx. Haare und Kleidung machen die Person aus.

export const LOOKS: Record<string, Look> = {
  // Kastanienbrauner Pagenkopf mit Pony, Ringelshirt
  lea: {
    ground: 'accent',
    skin: 'light',
    back: <path d="M23 66C19 34 30 15 50 15C70 15 81 34 77 66C74 70 66 70 62 67H38C34 70 26 70 23 66Z" className="chestnut" />,
    clothes: (
      <>
        <path d={BUST} className="paper" />
        <path d="M19 82C28 78 35 76 38 75L42 80C46 83 54 83 58 80L62 75C65 76 72 78 81 82L84 86C62 90 38 90 16 86ZM13 91C38 95 62 95 87 91L89 97C62 101 38 101 11 97Z" className="brand" />
      </>
    ),
    front: <path d="M26 56C23 32 33 18 50 18C67 18 77 32 74 56C71 50 70 44 69.500 37C58 40 42 40 30.500 37C30 44 29 50 26 56Z" className="chestnut" />,
    cheeks: true,
  },

  // Kurze schwarze Locken, Trikot mit Kragen
  malik: {
    ground: 'sky',
    skin: 'tan',
    clothes: (
      <>
        <path d={BUST} className="leaf" />
        <path d="M39 74L50 87L61 74L66 77L52 95H48L34 77Z" className="accent" />
      </>
    ),
    front: (
      <g className="dark">
        <path d="M28 44C26 30 35 21 50 21C65 21 74 30 72 44C69 37 64 34 50 34C36 34 31 37 28 44Z" />
        {[
          [31, 33],
          [37, 25],
          [46, 20.5],
          [55, 20.5],
          [63, 25],
          [69, 33],
        ].map(([x, y]) => (
          <circle key={x} cx={x} cy={y} r="7.5" />
        ))}
      </g>
    ),
  },

  // Hochgestecktes dunkles Haar, Halstuch und Ohrringe
  laurent: {
    ground: 'coral',
    skin: 'deep',
    back: <circle cx="50" cy="15" r="11" className="dark" />,
    clothes: (
      <>
        <path d={BUST} className="brand" />
        <path d="M36 73C43 80 57 80 64 73L67 80C58 88 42 88 33 80Z" className="accent" />
        <path d="M46 83L36 99L46 98L51 86Z" className="accent" />
      </>
    ),
    front: (
      <>
        <path d="M27 47C24 28 35 17 50 17C65 17 76 28 73 47C70 36 62 29 50 28C38 29 30 36 27 47Z" className="dark" />
        <circle cx="28" cy="57" r="2.6" className="accent" />
        <circle cx="72" cy="57" r="2.6" className="accent" />
      </>
    ),
  },

  // Seemannsmütze, weißer Bart, Rollkragen
  henri: {
    ground: 'leaf',
    skin: 'light',
    clothes: (
      <>
        <path d={BUST} className="shadow" />
        <path d="M38 73H62L64 82C56 86 44 86 36 82Z" className="brand" />
      </>
    ),
    front: (
      <>
        <path d="M28 49C29 55 33 58 38 57C44 54 56 54 62 57C67 58 71 55 72 49C74 67 64 80 50 80C36 80 26 67 28 49Z" className="grey" />
        <path d="M40 60.500C45 57.500 55 57.500 60 60.500C58 68 42 68 40 60.500Z" className="skin" />
        <path d="M28 34C25 20 37 12 50 12C63 12 75 20 72 34Z" className="brand" />
        <path d="M27 31H73V37H27Z" className="shadow" />
        <path d="M30 37H70C68 41.500 58 42 50 42C42 42 32 41.500 30 37Z" className="shadow" />
      </>
    ),
    cheeks: true,
  },
}
