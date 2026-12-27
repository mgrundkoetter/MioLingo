import type { Line } from '../content'
import { language } from '../language'

/** Unter jedem Wort steht das deutsche, die Wortstellung bleibt wie im Original. */
function WordByWord({ text, de }: { text: string; de: string }) {
  const german = de.split(' ')
  return (
    <span className="word-by-word">
      {text.split(' ').map((word, i) => (
        <span key={i}>
          <span className="foreign" lang={language.code}>
            {word}
          </span>
          <span className="small">{german[i]!.replaceAll('-', '\u00a0')}</span>
        </span>
      ))}
    </span>
  )
}

type Props = { line: Line; literally?: boolean; translated?: boolean }

/** Ein Satz mit Übersetzung, auf Wunsch Wort für Wort. */
export const LineText = ({ line, literally = false, translated = true }: Props) =>
  literally && line.literal ? (
    <WordByWord text={line.text} de={line.literal} />
  ) : (
    <>
      <span className="foreign" lang={language.code}>
        {line.text}
      </span>
      {translated && <span className="small">{line.de}</span>}
    </>
  )
