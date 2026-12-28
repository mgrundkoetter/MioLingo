import { useEffect, useState } from 'react'
import type { Roleplay, Turn } from '../../content'
import { playAudio, playSequence } from '../../platform/audio'
import { AssessmentStatus, RatedPhrase } from '../Assessment'
import { Bubble } from '../Bubble'
import { focusOnMount, Player, Recorder, SoundError } from '../controls'
import { useTapGuard } from '../hooks'
import { useSpeaking } from '../useSpeaking'
import { language } from '../../language'

const nextMine = (turns: Turn[], from: number) => {
  const at = turns.findIndex((t, i) => i >= from && t.options)
  return at < 0 ? turns.length : at
}

/** Der bekannte Dialog noch einmal, die eigene Rolle spricht man jetzt frei. */
export function RoleplayStep({ scene: { title, setting, partner, turns }, onDone }: { scene: Roleplay; onDone: () => void }) {
  const [at, setAt] = useState(() => nextMine(turns, 0))
  const [heard, setHeard] = useState(0)
  const [failed, setFailed] = useState(false)
  const guarded = useTapGuard(at)
  const current = turns[at]

  // Spielt, was das Gegenüber seit der letzten Antwort gesagt hat.
  useEffect(() => {
    void playSequence(turns.slice(heard, at).map((t) => t.audioId)).then((result) => setFailed(result === 'failed'))
    window.scrollTo({ top: document.body.scrollHeight, behavior: 'smooth' })
  }, [turns, heard, at])

  const proceed = () => {
    if (at >= turns.length - 1) return onDone()
    setHeard(at + 1)
    setAt(nextMine(turns, at + 1))
  }

  return (
    <div className="sides">
      <div>
        <div>
          <h1>{title}</h1>
          <p>{setting} Diesmal sprichst du deine Rolle selbst.</p>
        </div>
        <ol className="chat">
          {turns.slice(0, at).map((turn) => (
            <Bubble key={turn.audioId} turn={turn} partner={partner} onPlay={() => void playAudio(turn.audioId).then((ok) => setFailed(!ok))} />
          ))}
        </ol>
      </div>
      <div>
        {failed && <SoundError />}
        {current ? (
          <MyTurn key={at} turn={current} focus={heard > 0} guarded={guarded} onNext={proceed} />
        ) : (
          <button ref={focusOnMount} className="btn primary bottom" disabled={guarded} onClick={onDone}>
            Fertig
          </button>
        )}
      </div>
    </div>
  )
}

function MyTurn({ turn, focus, guarded, onNext }: { turn: Turn; focus: boolean; guarded: boolean; onNext: () => void }) {
  const { recorder, recording, revealed, reveal, assessment, compare } = useSpeaking({ text: turn.text, audioId: turn.audioId, open: false })

  // Nach dem Auflösen wächst der Bereich, „Weiter“ soll sichtbar bleiben.
  useEffect(() => {
    if (revealed) window.scrollTo({ top: document.body.scrollHeight, behavior: 'smooth' })
  }, [revealed, recorder.url])

  return (
    <section className="my-turn bottom" ref={focus ? focusOnMount : undefined} tabIndex={-1} aria-label="Du bist dran">
      <p className="small">Sag auf {language.language}</p>
      <p className={revealed ? undefined : 'phrase'}>{turn.de}</p>
      {revealed && <RatedPhrase text={turn.text} assessment={assessment} />}
      {revealed && !recording && <Player itemId={turn.audioId} autoPlay={!recorder.url} />}
      <AssessmentStatus assessment={assessment} />
      <Recorder recorder={recorder}>
        <button className="btn" onClick={compare}>
          Vergleichen
        </button>
      </Recorder>
      <button className={`btn ${revealed ? 'primary' : ''}`} disabled={recording || guarded} onClick={revealed ? onNext : reveal}>
        {revealed ? 'Weiter' : 'Lösung zeigen'}
      </button>
    </section>
  )
}
