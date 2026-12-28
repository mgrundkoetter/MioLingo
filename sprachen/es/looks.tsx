import { BUST, type Look } from '../../src/ui/look'

// Der Kopf sitzt bei allen gleich, siehe Figure.tsx. Haare und Kleidung machen die Person aus.

export const LOOKS: Record<string, Look> = {
  // Lange dunkle Wellen, Blume im Haar
  lucia: {
    ground: 'accent',
    skin: 'tan',
    back: <path d="M22 84C14 74 22 66 19 54C17 30 31 14 50 14C69 14 83 30 81 54C78 66 86 74 78 84C70 88 64 82 62 74H38C36 82 30 88 22 84Z" className="dark" />,
    clothes: (
      <>
        <path d={BUST} className="sky" />
        <path d="M37 75C41 86 59 86 63 75L68 77C64 93 36 93 32 77Z" className="paper" />
      </>
    ),
    front: (
      <>
        <path d="M27 53C22 31 33 18 50 18C67 18 78 31 73 53C72 42 64 33 54 28C46 36 32 40 27 53Z" className="dark" />
        <g className="coral">
          <circle cx="71" cy="26" r="5" />
          <circle cx="78" cy="30" r="5" />
          <circle cx="71" cy="35" r="5" />
        </g>
        <circle cx="73.500" cy="30.500" r="3" className="accent" />
      </>
    ),
    cheeks: true,
  },

  // Kurzes braunes Haar, Dreitagebart, Kochjacke
  mateo: {
    ground: 'sky',
    skin: 'light',
    clothes: (
      <>
        <path d={BUST} className="paper" />
        <path d="M38 74L50 86L62 74L66 78L52 94H48L34 78Z" className="coral" />
        <g className="shadow">
          <circle cx="41" cy="94" r="2" />
          <circle cx="59" cy="94" r="2" />
        </g>
      </>
    ),
    front: (
      <>
        <path d="M28 52C29 60 34 65 39 63C44 58 56 58 61 63C66 65 71 60 72 52C73 68 64 77.500 50 77.500C36 77.500 27 68 28 52Z" className="chestnut" />
        <path d="M27 47C23 27 36 15 53 16C68 17 77 29 73 47C71 41 69 37 66 34C55 37 42 34 35 30C31 35 29 40 27 47Z" className="chestnut" />
      </>
    ),
  },

  // Grauer Dutt, große Ohrringe, Schultertuch
  carmen: {
    ground: 'coral',
    skin: 'tan',
    back: <circle cx="50" cy="14" r="10" className="grey" />,
    clothes: (
      <>
        <path d={BUST} className="shadow" />
        <path d="M37 75L50 96L63 75L77 80L60 101H40L23 80Z" className="accent" />
      </>
    ),
    front: (
      <>
        <path d="M27 48C24 28 35 17 50 17C65 17 76 28 73 48C70 36 61 28 50 24C39 28 30 36 27 48Z" className="grey" />
        <circle cx="27.500" cy="59" r="3.6" className="accent" />
        <circle cx="72.500" cy="59" r="3.6" className="accent" />
      </>
    ),
    cheeks: true,
  },

  // Schiebermütze, Schnauzbart, Hemd
  javier: {
    ground: 'leaf',
    skin: 'light',
    clothes: (
      <>
        <path d={BUST} className="accent" />
        <path d="M38 74L50 84L62 74L67 79L55 91L50 86L45 91L33 79Z" className="paper" />
      </>
    ),
    front: (
      <>
        <path d="M27 46L27 34H33V44ZM73 46L73 34H67V44Z" className="dark" />
        <path d="M50 58C54 55 61 56 64 62C58 65 53 63 50 61C47 63 42 65 36 62C39 56 46 55 50 58Z" className="dark" />
        <path d="M25 35C24 20 36 12 51 12C66 12 77 21 75 35Z" className="shadow" />
        <path d="M24 33C36 28 64 28 80 36C70 40 34 41 24 37Z" className="brand" />
      </>
    ),
  },
}
