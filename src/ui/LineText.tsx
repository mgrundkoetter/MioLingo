import type { Line } from '../content'

/** Unter jedem italienischen Wort steht das deutsche, die Wortstellung bleibt italienisch. */
function WordByWord({ it, de }: { it: string; de: string }) {
  const german = de.split(' ')
  return (
    <span className="word-by-word">
      {it.split(' ').map((word, i) => (
        <span key={i}>
          <span className="italian" lang="it">
            {word}
          </span>
          <span className="small">{german[i]!.replaceAll('-', '\u00a0')}</span>
        </span>
      ))}
    </span>
  )
}

type Props = { line: Line; literally?: boolean; translated?: boolean }

/** Ein italienischer Satz mit Übersetzung, auf Wunsch Wort für Wort. */
export const LineText = ({ line, literally = false, translated = true }: Props) =>
  literally && line.literal ? (
    <WordByWord it={line.it} de={line.literal} />
  ) : (
    <>
      <span className="italian" lang="it">
        {line.it}
      </span>
      {translated && <span className="small">{line.de}</span>}
    </>
  )
