import { useEffect, useState } from 'react'
import type { Dialog, Turn } from '../../content'
import { seeded, shuffle } from '../../core/random'
import { playAudio, playSequence } from '../../platform/audio'
import { isAnswerConfirmed } from '../../platform/answers'
import { Bubble } from '../Bubble'
import { focusOnMount, SoundError } from '../controls'
import { useTapGuard } from '../hooks'
import { Mixed } from '../RuleBody'
import { language } from '../../language'

const nextChoice = (turns: Turn[], from: number) => {
  const at = turns.findIndex((t, i) => i >= from && t.options)
  return at < 0 ? turns.length : at
}

/** Das Gegenüber spricht, man wählt die passende Antwort und spricht sie mit. */
export function DialogStep({ scene, onDone }: { scene: Dialog; onDone: () => void }) {
  const { turns } = scene
  const [at, setAt] = useState(() => nextChoice(turns, 0))
  const [heard, setHeard] = useState(0)
  const [wrong, setWrong] = useState<string[]>([])
  const [solved, setSolved] = useState(false)
  const [failed, setFailed] = useState(false)
  const current = turns[at]
  const [marked, setMarked] = useState<string>()
  const [confirm] = useState(isAnswerConfirmed)
  const guarded = useTapGuard(`${at} ${solved}`)
  const settling = confirm && solved && guarded
  const play = (turn: Turn) => void playAudio(turn.audioId).then((ok) => setFailed(!ok))
  const [orders] = useState(() => turns.map((t, i) => shuffle(t.options ?? [], seeded(Date.now() + i))))

  // Spielt, was das Gegenüber seit der letzten Antwort gesagt hat.
  useEffect(() => {
    void playSequence(turns.slice(heard, at).map((t) => t.audioId)).then((result) => setFailed(result === 'failed'))
    window.scrollTo({ top: document.body.scrollHeight, behavior: 'smooth' })
  }, [turns, heard, at])

  const choose = (option: string) => {
    setMarked(undefined)
    if (option !== current!.text) return setWrong([...wrong, option])
    setSolved(true)
    play(current!)
  }

  const proceed = () => {
    if (at === turns.length - 1) return onDone()
    setHeard(at + 1)
    setAt(nextChoice(turns, at + 1))
    setWrong([])
    setSolved(false)
  }

  return (
    <div className="sides">
      <div>
        <div>
          <h1>{scene.title}</h1>
          <p>{scene.setting}</p>
        </div>
        <ol className="chat">
          {turns.slice(0, solved ? at + 1 : at).map((turn) => (
            <Bubble key={turn.audioId} turn={turn} partner={scene.partner} onPlay={() => play(turn)} />
          ))}
        </ol>
      </div>
      <div>
        {failed && <SoundError />}

        {current && !solved && (
          <div key={at} ref={heard ? focusOnMount : undefined} tabIndex={-1} className="bottom column" lang={language.code} role="group" aria-label="Deine Antwort">
            {orders[at]!.map((option) => (
              <button key={option} className={`choice ${wrong.includes(option) ? 'clash' : ''}`} disabled={wrong.includes(option)} aria-pressed={confirm ? marked === option : undefined} onClick={() => (confirm ? setMarked(option) : choose(option))}>
                {option}
              </button>
            ))}
          </div>
        )}
        <div aria-live="polite">
          {wrong.length > 0 && !solved && <p>„{wrong.at(-1)}“ passt hier nicht. Versuch eine andere Antwort.</p>}
          {solved && (
            <p className="why">
              <Mixed text={current!.why!} /> Sprich deine Antwort jetzt laut nach.
            </p>
          )}
        </div>
        {current && !solved && confirm && (
          <button className="btn primary" disabled={!marked} onClick={() => choose(marked!)}>
            Prüfen
          </button>
        )}
        {(solved || !current) && (
          <button key={at} ref={focusOnMount} disabled={!current && guarded} aria-disabled={settling} className={`btn primary ${solved ? '' : 'bottom'}`} onClick={() => settling || (current ? proceed() : onDone())}>
            Weiter
          </button>
        )}
      </div>
    </div>
  )
}
