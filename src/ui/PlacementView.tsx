import { useEffect, useState } from 'react'
import type { Unit } from '../content'
import { isAccepted } from '../core/answer'
import { entryUnit, isPlaced, place, placementShare, startPlacement, testedUnit, type Placement } from '../core/placement'
import type { Progress } from '../core/progress'
import { seeded } from '../core/random'
import { firstOpenUnit, placementSteps } from '../core/session'
import { language } from '../language'
import { preloadAudio, stopAudio } from '../platform/audio'
import { CloseButton, focusOnMount } from './controls'
import { Picture } from './Picture'
import { GapStep } from './steps/GapStep'
import { TilesStep } from './steps/TilesStep'

type Props = {
  units: Unit[]
  strict: boolean
  progress: Progress

  /** `entry` ist die Einheit, mit der es weitergeht. */
  onPlace: (entry: number, results: Record<string, boolean>) => void
  onClose: () => void
}

const stepsFor = (units: Unit[], placement: Placement, sound: boolean) => placementSteps(units[testedUnit(placement)]!, sound, seeded(Date.now()))

export function PlacementView({ units, strict, progress, onPlace, onClose }: Props) {
  const [placement, setPlacement] = useState(() => startPlacement(units.length, firstOpenUnit(units, progress)))
  const [sound, setSound] = useState(() => navigator.onLine)
  const [steps, setSteps] = useState(() => stepsFor(units, placement, sound))
  const step = steps[placement.round.length]!

  useEffect(() => {
    window.scrollTo(0, 0)
    preloadAudio(steps.filter((s) => s.type === 'tiles' && s.prompt === 'audio').map((s) => s.item.id))
  }, [steps])

  const answer = (correct: boolean) => {
    stopAudio()
    const after = place(placement, step.item.id, correct)
    setPlacement(after)
    if (!after.round.length && !isPlaced(after)) setSteps(stepsFor(units, after, sound))
    window.scrollTo(0, 0)
  }

  if (isPlaced(placement)) return <Suggestion units={units} placement={placement} progress={progress} onPlace={onPlace} onClose={onClose} />

  const listening = step.type === 'tiles' && step.prompt === 'audio'

  return (
    <main className="session">
      <header className="topbar">
        <CloseButton onClick={onClose} />
        <progress value={placementShare(placement)} max={1} aria-label="Fortschritt der Einstufung" />
      </header>

      <div className="step" key={`${step.item.id}-${listening}`}>
        {step.type === 'gap' ? (
          <GapStep step={step} checked={false} action="Weiter" onCheck={(v) => answer(isAccepted(v, strict || undefined))} />
        ) : (
          <TilesStep step={step} checked={false} action="Weiter" onCheck={(v) => answer(isAccepted(v, strict || undefined))} />
        )}
      </div>

      <button className="link skip" onClick={() => answer(false)}>
        Weiß ich nicht
      </button>
      {listening && (
        <button
          className="link skip"
          onClick={() => {
            stopAudio()
            setSound(false)
            setSteps(steps.map((s) => (s.type === 'tiles' ? { ...s, prompt: 'text' } : s)))
          }}
        >
          Kann gerade nicht hören
        </button>
      )}
    </main>
  )
}

type SuggestionProps = Omit<Props, 'strict'> & { placement: Placement }

function Suggestion({ units, placement, progress, onPlace, onClose }: SuggestionProps) {
  const [entry, setEntry] = useState(() => entryUnit(placement))
  const unit = units[entry]!
  const words = unit.lessons[0]!.words
  const skipped = entry - placement.start

  return (
    <main className="page finish">
      <section className="hero">
        <h1 ref={focusOnMount} tabIndex={-1}>
          Dein Einstieg
        </h1>
        <p aria-live="polite">
          Du startest bei Einheit {entry + 1}, <span className="strong">{unit.title}</span>.
        </p>
      </section>
      <div className="sides">
        <div>
          <Picture unit={unit} progress={progress} />
          <p>
            {unit.subtitle}. Die ersten Wörter sind{' '}
            <span className="foreign" lang={language.code}>
              {words.map((w) => w.text).join(', ')}
            </span>
            .
          </p>
        </div>
        <div>
          <p>{skipped ? `${skipped === 1 ? 'Die Einheit davor gilt' : `Die ${skipped} Einheiten davor gelten`} als geschafft. Ihre Übungen unter „Anwenden“ bleiben offen, damit kannst du auffrischen.` : 'Hier baut alles in Ruhe aufeinander auf.'}</p>
          <div className="player">
            <button className="btn" disabled={entry <= placement.start} onClick={() => setEntry(entry - 1)}>
              Eine früher
            </button>
            <button className="btn" disabled={entry >= units.length - 1} onClick={() => setEntry(entry + 1)}>
              Eine später
            </button>
          </div>
          <button className="btn primary bottom" onClick={() => onPlace(entry, placement.results)}>
            Hier anfangen
          </button>
          {skipped > 0 && (
            <button className="link" onClick={onClose}>
              Nichts überspringen
            </button>
          )}
        </div>
      </div>
    </main>
  )
}
