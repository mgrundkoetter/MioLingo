import { LOOKS } from '#sprache/looks'
import type { Voice } from '../content'

// Brustbilder auf einer Fliese von 100 x 100. Haare und Kleidung stehen im Sprachpaket. Farben: siehe .figure in app.css.

type Props = { who: Voice; talking?: boolean; className?: string }

/** Eine der wiederkehrenden Figuren. Sie blinzelt, und beim Sprechen bewegt sich der Mund. */
export function Figure({ who, talking = false, className = '' }: Props) {
  const { ground, skin = '', back, clothes, front, cheeks } = LOOKS[who]!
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
