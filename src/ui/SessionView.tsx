import { useEffect, useState } from 'react'
import { isAccepted, type Verdict } from '../core/answer'
import { advance, newResults, startRun, stepAudio, type Run } from '../core/run'
import { isScene, type Session } from '../core/session'
import { playAudio, preloadAudio, stopAudio } from '../platform/audio'
import { isPronunciationOn, loadPronunciation, releasePronunciation } from '../platform/pronunciation'
import { releaseMic } from '../platform/recorder'
import { CloseButton, Player } from './controls'
import { Mixed, RuleBody } from './RuleBody'
import { DialogStep } from './steps/DialogStep'
import { DiscoverStep } from './steps/DiscoverStep'
import { ExamListeningStep } from './steps/ExamListeningStep'
import { ExamTaskStep } from './steps/ExamTaskStep'
import { ExplainStep } from './steps/ExplainStep'
import { GapStep } from './steps/GapStep'
import { IntroStep } from './steps/IntroStep'
import { ListeningStep } from './steps/ListeningStep'
import { PairsStep } from './steps/PairsStep'
import { ReadingStep } from './steps/ReadingStep'
import { RoleplayStep } from './steps/RoleplayStep'
import { SpeakStep } from './steps/SpeakStep'
import { StoryStep } from './steps/StoryStep'
import { TellStep } from './steps/TellStep'
import { TilesStep } from './steps/TilesStep'
import { TypeStep } from './steps/TypeStep'
import { language } from '../language'

type Props = {
  session: Session

  /** Fehlende Apostrophe zählen als Fehler. */
  strict?: boolean
  onGrade: (itemId: string, correct: boolean) => void

  /** Vor einem Dialog am Ende, damit ein Abbruch dort nichts verwirft. */
  onExercisesDone: () => void
  onQuit: () => void
  onFinish: (run: Run) => void
}

const HINTS: Record<Verdict, string> = {
  correct: 'Richtig',
  accent: language.nearly,
  wrong: 'Noch nicht ganz',
}

export function SessionView({ session, strict, onGrade, onExercisesDone, onQuit, onFinish }: Props) {
  const [run, setRun] = useState(() => startRun(session.steps, !session.test && !session.exam))
  const [turn, setTurn] = useState(0)
  const [verdict, setVerdict] = useState<Verdict>()
  const step = run.queue[0]!

  useEffect(() => {
    window.scrollTo(0, 0)
    preloadAudio(session.steps.flatMap(stepAudio))
  }, [session])

  // Das Modell braucht einige Sekunden zum Starten, deshalb schon vor der ersten Aufnahme.
  useEffect(() => {
    if (!isPronunciationOn() || !session.steps.some((s) => s.type === 'speak' || s.type === 'roleplay')) return
    loadPronunciation().catch(() => {})
    return releasePronunciation
  }, [session])

  useEffect(() => releaseMic, [])

  const next = (results: Record<string, boolean>) => {
    stopAudio()
    for (const [id, correct] of newResults(run, results)) onGrade(id, correct)
    const after = advance(run, results)
    if (!after.queue.length) return onFinish(after)
    if (isScene(after.queue[0]!) && !isScene(step)) onExercisesDone()
    setRun(after)
    setVerdict(undefined)
    setTurn(turn + 1)
    window.scrollTo(0, 0)
  }

  const check = (itemId: string) => (result: Verdict) => {
    setVerdict(result)
    void playAudio(itemId)
  }

  const body = () => {
    switch (step.type) {
      case 'intro':
        return <IntroStep items={step.items} onDone={() => next({})} />
      case 'discover':
        return <DiscoverStep discovery={step.discovery} onDone={() => next({})} />
      case 'explain':
        return <ExplainStep rule={step.rule} onDone={() => next({})} />
      case 'dialog':
        return <DialogStep scene={step.scene} onDone={() => next({})} />
      case 'roleplay':
        return <RoleplayStep scene={step.scene} onDone={() => next({})} />
      case 'story':
        return <StoryStep scene={step.scene} onDone={() => next({})} />
      case 'listening':
        return <ListeningStep scene={step.scene} onDone={() => next({})} />
      case 'reading':
        return <ReadingStep scene={step.scene} onDone={() => next({})} />
      case 'exam-listening':
        return <ExamListeningStep exam={step.exam} onDone={next} />
      case 'exam-task':
        return <ExamTaskStep exam={step.exam} skill={step.skill} onDone={next} />
      case 'tell':
        return <TellStep scene={step.scene} onDone={() => next({})} />
      case 'pairs':
        return <PairsStep items={step.items} graded={step.graded} onDone={next} />
      case 'speak':
        return <SpeakStep item={step.item} recall={step.recall} onDone={next} />
      case 'tiles':
        return <TilesStep step={step} checked={!!verdict} onCheck={check(step.item.id)} />
      case 'gap':
        return <GapStep step={step} checked={!!verdict} onCheck={check(step.item.id)} />
      case 'type':
        return <TypeStep item={step.item} prompt={step.prompt} checked={!!verdict} onCheck={check(step.item.id)} />
    }
  }

  const accepted = !!verdict && isAccepted(verdict, strict || undefined)
  const listening = (step.type === 'type' || step.type === 'tiles') && step.prompt === 'audio'

  return (
    <main className="session">
      <header className="topbar">
        <CloseButton onClick={onQuit} />
        <progress value={run.done} max={run.total} aria-label="Fortschritt der Sitzung" />
      </header>

      <div className="step" key={turn}>
        {body()}
      </div>

      {(listening || step.type === 'speak') && !verdict && (
        <button className="link skip" onClick={() => next({})}>
          {listening ? 'Kann gerade nicht hören' : 'Kann gerade nicht sprechen'}
        </button>
      )}

      {verdict && 'item' in step && (
        <section className={`feedback ${accepted ? 'right' : 'wrong'}`} aria-live="polite">
          {accepted && (
            <p className="praise" lang={language.code}>
              {language.praise[turn % language.praise.length]}
            </p>
          )}
          <h2>{verdict === 'accent' && !accepted ? language.nearly.replace('Richtig', 'Fast') : HINTS[verdict]}</h2>
          <p className="phrase foreign" lang={language.code}>
            {step.item.text}
          </p>
          <p>{step.item.de}</p>
          {step.item.why && (step.type === 'gap' || verdict === 'wrong') && (
            <p className="why">
              <Mixed text={step.item.why} />
            </p>
          )}
          {step.item.rule && (step.type === 'gap' || verdict === 'wrong') && (
            <details>
              <summary>Regel: {step.item.rule.title}</summary>
              <RuleBody rule={step.item.rule} />
            </details>
          )}
          <Player itemId={step.item.id} />
          <button
            className="btn primary"
            ref={(button) => button?.focus({ preventScroll: true })}
            onClick={() => next({ [step.item.id]: accepted })}
          >
            Weiter
          </button>
          {verdict === 'wrong' && step.type === 'type' && step.prompt === 'text' && (
            <button className="link" onClick={() => next({ [step.item.id]: true })}>
              Meine Antwort war auch richtig
            </button>
          )}
        </section>
      )}
    </main>
  )
}
