import { useEffect, useState } from 'react'
import { units, type Item } from '../content'
import { levelOf } from '../core/leaderboard'
import type { Progress } from '../core/progress'
import { seeded } from '../core/random'
import { needsRefill, PENALTY_SECONDS, refill, solve, SPRINT_SECONDS, sprintDeck, sprintWords, startBoard, tierOf, type Slot } from '../core/sprint'
import { playAudio, preloadAudio, stopAudio } from '../platform/audio'
import { membership, queueResult } from '../platform/leaderboard'
import { CloseButton, Lines } from './controls'
import { Medal, toNextTier } from './Medal'
import { SprintRanking } from './Ranking'
import { language } from '../language'

type Side = 'text' | 'de'
type Choice = { side: Side; id: string }
type Props = { progress: Progress; onFinish: (solved: number) => void; onClose: () => void }

const TICK = 100

const clock = (seconds: number) => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`

/** Neue Runden bekommen über den key einen frischen Zustand. */
export function SprintView(props: Props) {
  const [round, setRound] = useState(0)
  return <Round key={round} {...props} onRestart={() => setRound(round + 1)} />
}

function Round({ progress, onFinish, onClose, onRestart }: Props & { onRestart: () => void }) {
  const [game] = useState(() => {
    const rng = seeded(Date.now())
    const words = sprintWords(units, progress)
    return { rng, words, level: levelOf(words.length), member: membership(), deck: sprintDeck(words, progress, rng), best: progress.sprintBest ?? 0 }
  })
  const [board, setBoard] = useState(() => startBoard(game.words, game.deck, game.rng))
  const [left, setLeft] = useState(SPRINT_SECONDS * 1000)
  const [selected, setSelected] = useState<Choice>()
  const [clash, setClash] = useState<Choice[]>([])
  const [missed, setMissed] = useState<Item[]>([])
  const over = left <= 0
  const tier = tierOf(board.solved)

  useEffect(() => preloadAudio(game.deck.slice(0, 30).map((w) => w.id)), [game])

  // Zählt nur, solange die App sichtbar ist. Lange Pausen zwischen zwei Takten zählen nicht mit.
  useEffect(() => {
    if (over) return
    let last = performance.now()
    const timer = setInterval(() => {
      const now = performance.now()
      const passed = Math.min(now - last, TICK * 5)
      last = now
      if (document.visibilityState === 'visible') setLeft((ms) => ms - passed)
    }, TICK)
    return () => clearInterval(timer)
  }, [over])

  useEffect(() => {
    if (!over) return
    stopAudio()
    onFinish(board.solved)
    queueResult(board.solved, game.level)
    // Nur beim Ende der Runde, danach ändert sich das Ergebnis nicht mehr.
    // oxlint-disable-next-line react-hooks/exhaustive-deps
  }, [over])

  useEffect(() => {
    if (!needsRefill(board)) return
    const timer = setTimeout(() => setBoard((b) => refill(b, game.words, game.rng)), 350)
    return () => clearTimeout(timer)
  }, [board, game])

  const pick = (choice: Choice) => {
    if (choice.side === 'text') void playAudio(choice.id)
    setClash([])
    if (!selected || selected.side === choice.side) return setSelected(choice)
    setSelected(undefined)
    if (selected.id === choice.id) return setBoard((b) => solve(b, choice.id))
    setClash([selected, choice])
    setLeft((ms) => ms - PENALTY_SECONDS * 1000)
    const word = board.text.find((s) => s.item.id === (choice.side === 'text' ? choice.id : selected.id))!.item
    setMissed((list) => (list.includes(word) ? list : [...list, word]))
  }

  if (over) {
    const record = board.solved > game.best
    return (
      <main className="page finish">
        <section className="hero">
          <Medal tier={tier} className="fresh big" />
          <h1 className="display" lang={language.code}>
            {record ? language.sprint.record : language.sprint.over}
          </h1>
          <p className="score">{board.solved}</p>
          <p>{board.solved === 1 ? 'Paar gefunden' : 'Paare gefunden'}</p>
          <p>
            {tier && <span className="strong">{tier.name}. </span>}
            {toNextTier(board.solved)}
          </p>
          {game.best > 0 && <p>{record ? `Dein alter Rekord war ${game.best}.` : `Dein Rekord ist ${game.best}.`}</p>}
        </section>
        {game.member && (
          <section>
            <h2>Rangliste</h2>
            <SprintRanking member={game.member} level={game.level} />
          </section>
        )}
        {missed.length > 0 && (
          <section>
            <h2>Noch wacklig</h2>
            <Lines lines={missed.map(({ id, text, de }) => ({ audioId: id, text, de }))} />
          </section>
        )}
        <div className="bottom split">
          <button className="btn" onClick={onClose}>
            Fertig
          </button>
          <button className="btn primary" onClick={onRestart}>
            Noch eine Runde
          </button>
        </div>
      </main>
    )
  }

  const seconds = Math.ceil(left / 1000)
  const column = (side: Side, slots: Slot[]) => (
    <div className="column" lang={side === 'de' ? 'de' : language.code}>
      {slots.map(({ item, done }) => {
        const is = (choice?: Choice) => choice?.side === side && choice.id === item.id
        return (
          <button
            key={item.id}
            className={`choice ${clash.some(is) ? 'clash' : ''}`}
            aria-pressed={is(selected)}
            disabled={done}
            onClick={() => pick({ side, id: item.id })}
          >
            {item[side]}
          </button>
        )
      })}
    </div>
  )

  return (
    <main className="session">
      <header className="topbar">
        <CloseButton onClick={onClose} />
        <progress className={seconds <= 10 ? 'urgent' : ''} value={left} max={SPRINT_SECONDS * 1000} aria-label="Verbleibende Zeit" />
        <span className="strong clock">{clock(seconds)}</span>
      </header>
      <div className="step">
        <div className="caption">
          <h1>Paare-Sprint</h1>
          <p className="tally">
            {tier && <Medal key={tier.id} tier={tier} className="fresh" />}
            <span key={board.solved}>{board.solved}</span> {board.solved === 1 ? 'Paar' : 'Paare'}
          </p>
        </div>
        <div className="pairs sprint">
          {column('text', board.text)}
          {column('de', board.de)}
        </div>
        <p role="status">
          {clash.length > 0 ? `Das passt nicht zusammen, ${PENALTY_SECONDS} Sekunden Abzug.` : tier?.pairs === board.solved && <span className="strong">{tier.name} erreicht!</span>}
        </p>
      </div>
    </main>
  )
}
