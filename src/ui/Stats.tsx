import type { ReactNode } from 'react'
import { paths, units, unitWords } from '../content'
import { pathOf } from '../core/path'
import { weekOf, type Day } from '../core/dates'
import type { Progress } from '../core/progress'
import { isSecure } from '../core/srs'
import { streak, streakTierOf } from '../core/streak'
import { daysInRow, StreakBadge, toNextStreakTier } from './StreakBadge'
import { Tile } from './Tile'

const WEEKDAYS = ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So']

export function Week({ progress, today, children }: { progress: Progress; today: Day; children?: ReactNode }) {
  const days = streak(progress.days, today)
  return (
    <section>
      <h2>Diese Woche</h2>
      <ol className="week">
        {weekOf(today).map((day, i) => {
          const active = progress.days.includes(day)
          return (
            <li key={day} aria-current={day === today ? 'date' : undefined}>
              <Tile motif={0} painted={active} />
              <span className="small">{WEEKDAYS[i]}</span>
              {active && <span className="visually-hidden">geübt</span>}
            </li>
          )
        })}
      </ol>
      {days > 0 && (
        <div className="rank">
          <StreakBadge days={days} />
          <p>
            <span className="strong">{[streakTierOf(days)?.name, daysInRow(days)].filter(Boolean).join(', ')}</span>
            <span>{toNextStreakTier(days)}</span>
          </p>
        </div>
      )}
      {children}
    </section>
  )
}

export function WordProgress({ progress }: { progress: Progress }) {
  const { units: planned } = pathOf(paths, progress)

  // Wörter aus dem anderen Pfad zählen erst mit, wenn man sie geübt hat.
  const words = units.flatMap((u) => unitWords(u).filter((w) => planned.includes(u) || progress.cards[w.id]))
  const seen = words.filter((w) => progress.cards[w.id]).length
  const secure = words.filter((w) => progress.cards[w.id] && isSecure(progress.cards[w.id]!)).length

  return (
    <section>
      <div className="caption">
        <h2>Dein Wortschatz</h2>
        <span className="strong">
          {seen} von {words.length}
        </span>
      </div>
      <div className="vocabulary" aria-hidden="true">
        <span className="seen" style={{ scale: `${seen / words.length} 1` }} />
        <span className="secure" style={{ scale: `${secure / words.length} 1` }} />
      </div>
      <p className="small">
        {secure === 0 ? 'Was du nach zwei Wochen noch weißt, zählt als sicher.' : `Davon ${secure === 1 ? 'sitzt 1 Wort' : `sitzen ${secure} Wörter`} sicher.`}
      </p>
    </section>
  )
}
