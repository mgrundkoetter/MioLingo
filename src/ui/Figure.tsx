import type { ReactNode } from 'react'
import type { Voice } from '../content'

// Brustbilder auf einer Fliese von 100 x 100. Der Kopf sitzt bei allen gleich,
// Haare und Kleidung machen die Person aus. Farben: siehe .figure in app.css.

type Look = { ground: string; skin?: string; back?: ReactNode; clothes: ReactNode; front: ReactNode; cheeks?: boolean }

const BUST = 'M10 101C11 83 27 77 41 74H59C73 77 89 83 90 101Z'

const LOOKS: Record<Voice, Look> = {
  // Kurze dunkle Haare, Bart, Schal
  marco: {
    ground: 'lemon',
    clothes: (
      <>
        <path d={BUST} className="cobalt" />
        <path d="M34 73C42 80 58 80 66 73L69 82C58 90 42 90 31 82Z" className="coral" />
        <path d="M57 84L68 82L71 101H60Z" className="coral" />
      </>
    ),
    front: (
      <>
        <path d="M29 45C31 71 40 76 50 76C60 76 69 71 71 45C68 53 66 57 61 57C57 54 43 54 39 57C34 57 32 53 29 45Z" className="dark" />
        <path d="M28 45C24 25 35 15 49 16C54 11 72 15 73 31C74 37 73 42 72 45C70 39 69 35 65 32C56 35 43 34 36 30C32 34 30 39 28 45Z" className="dark" />
      </>
    ),
  },

  // Schulterlange Wellen, Ohrringe
  giulia: {
    ground: 'sky',
    back: <path d="M50 13C28 13 23 30 24 46C24 56 17 62 21 71C24 78 34 80 40 78H60C66 80 76 78 79 71C83 62 76 56 76 46C77 30 72 13 50 13Z" className="brown" />,
    clothes: (
      <>
        <path d={BUST} className="leaf" />
        <path d="M39 74C41 86 59 86 61 74L57 72H43Z" className="skin" />
      </>
    ),
    front: (
      <>
        <path d="M27 48C25 27 37 17 51 17C66 17 75 28 73 48C71 41 68 35 60 28C53 35 37 36 32 38C29 41 28 44 27 48Z" className="brown" />
        <circle cx="28.5" cy="59" r="3" className="lemon" />
        <circle cx="71.5" cy="59" r="3" className="lemon" />
      </>
    ),
    cheeks: true,
  },

  // Roter Dutt mit Haarband, runde Brille
  sofia: {
    ground: 'leaf',
    skin: 'light',
    back: (
      <>
        <circle cx="50" cy="12" r="11" className="red" />
        <path d="M27 50C23 27 34 17 50 17C66 17 77 27 73 50Z" className="red" />
      </>
    ),
    clothes: (
      <>
        <path d={BUST} className="lemon" />
        <path d="M40 74L50 87L60 74L65 77L52 95H48L35 77Z" className="paper" />
      </>
    ),
    front: (
      <>
        <path d="M27 47C25 28 36 18 50 18C64 18 75 28 73 47C70 40 67 36 63 33C52 37 40 34 37 31C32 35 29 41 27 47Z" className="red" />
        <path d="M31 31C37 21 63 21 69 31" className="band" />
        <g className="glasses">
          <circle cx="41" cy="47" r="7.5" />
          <circle cx="59" cy="47" r="7.5" />
          <path d="M48.5 46C49.5 45 50.5 45 51.5 46" />
        </g>
      </>
    ),
    cheeks: true,
  },

  // Zerzauste Haare, Sommersprossen, Ringelshirt
  leo: {
    ground: 'coral',
    clothes: (
      <>
        <path d="M18 101C19 85 31 78 42 75H58C69 78 81 85 82 101Z" className="paper" />
        <path d="M23 86C38 91 62 91 77 86L80 92C62 97 38 97 20 92Z" className="cobalt" />
      </>
    ),
    front: (
      <>
        <path d="M27 46C22 37 24 29 29 27C27 21 32 17 37 19C39 12 47 12 50 16C55 10 63 12 63 18C70 16 74 22 71 27C77 31 77 39 73 46C72 40 70 37 67 35L62 38L57 33L51 38L45 33L39 38L33 35C30 38 28 41 27 46Z" className="chestnut" />
        <g className="freckles">
          {[35, 38.5, 61.5, 65].map((x, i) => (
            <circle key={x} cx={x} cy={i % 3 ? 56.5 : 54.5} r=".9" />
          ))}
        </g>
      </>
    ),
  },
}

type Props = { who: Voice; talking?: boolean; className?: string }

/** Eine der wiederkehrenden Figuren. Sie blinzelt, und beim Sprechen bewegt sich der Mund. */
export function Figure({ who, talking = false, className = '' }: Props) {
  const { ground, skin = '', back, clothes, front, cheeks } = LOOKS[who]
  return (
    <svg viewBox="0 0 100 100" aria-hidden="true" className={`figure ${who} ${skin} ${talking ? 'talking' : ''} ${className}`}>
      <rect width="100" height="100" className={ground} />
      {back}
      <path d="M42 62H58V77C54 81 46 81 42 77Z" className="shade" />
      {clothes}
      <circle cx="29" cy="49" r="4.5" className="skin" />
      <circle cx="71" cy="49" r="4.5" className="skin" />
      <path d="M50 23C36 23 29 32 29 46C29 61 38 72 50 72C62 72 71 61 71 46C71 32 64 23 50 23Z" className="skin" />
      {cheeks && (
        <g className="cheeks">
          <circle cx="36.5" cy="57" r="4" />
          <circle cx="63.5" cy="57" r="4" />
        </g>
      )}
      {front}
      <g className="eyes">
        <ellipse cx="41" cy="47" rx="2.4" ry="3" />
        <ellipse cx="59" cy="47" rx="2.4" ry="3" />
      </g>
      <path d="M37 40.5C39 38.7 43 38.7 45 40M55 40C57 38.7 61 38.7 63 40.5" className="brows" />
      <path d="M50 49C51.5 52 52 53.5 49.5 54.5" className="nose" />
      <path d="M43 61C46 65.5 54 65.5 57 61Z" className="smile" />
      <ellipse cx="50" cy="62.5" rx="5" ry="4" className="open" />
    </svg>
  )
}
