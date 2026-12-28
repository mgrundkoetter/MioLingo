import type { Item } from '../../content'
import { needsArticle } from '../../core/answer'
import { AssessmentStatus, RatedPhrase } from '../Assessment'
import { Player, Recorder } from '../controls'
import { useSpeaking } from '../useSpeaking'
import { language } from '../../language'

type Props = { item: Item; recall: boolean; onDone: (results: Record<string, boolean>) => void }

/** Neue Sätze werden nachgesprochen, Bekanntes wird aus dem Deutschen abgerufen. */
export function SpeakStep({ item, recall, onDone }: Props) {
  const tolerance = item.kind === 'word' ? language.wordTolerance : 0
  const { recorder, recording, revealed, reveal, assessment, compare } = useSpeaking({ text: item.text, audioId: item.id, tolerance, open: !recall })

  return (
    <div className="sides">
      <div>
        <h1>{recall ? `Sag es auf ${language.language}` : 'Hör zu und sprich nach'}</h1>
        <div className="prompt">
          {revealed && <RatedPhrase text={item.text} assessment={assessment} />}
          <p className={revealed ? undefined : 'phrase'}>{item.de}</p>
          {!revealed && needsArticle(item) && <p className="small">Mit Artikel</p>}
          {revealed && !recording && <Player itemId={item.id} autoPlay={!recorder.url} />}
        </div>
      </div>
      <div>
        <AssessmentStatus assessment={assessment} />
        <Recorder recorder={recorder}>
          <button className="btn" onClick={compare}>
            Vergleichen
          </button>
        </Recorder>

        {revealed ? (
          <div className="bottom split">
            <button className="btn" disabled={recording} onClick={() => onDone({ [item.id]: false })}>
              Noch mal üben
            </button>
            <button className="btn primary" disabled={recording} onClick={() => onDone({ [item.id]: true })}>
              Ging gut
            </button>
          </div>
        ) : (
          <button className="btn bottom" disabled={recording} onClick={reveal}>
            Lösung zeigen
          </button>
        )}
      </div>
    </div>
  )
}
