import { units } from '../content'
import { weekOf, type Day } from '../core/dates'
import type { Progress } from '../core/progress'
import { isSecure } from '../core/srs'
import { streak } from '../core/streak'
import { Tile } from './Maiolica'

const WEEKDAYS = ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So']

export function Week({ progress, today }: { progress: Progress; today: Day }) {
  const days = streak(progress.days, today)
  return (
    <section>
      <div className="caption">
        <h2>Diese Woche</h2>
        {days > 0 && <span className="strong">{days === 1 ? '1 Tag in Folge' : `${days} Tage in Folge`}</span>}
      </div>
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
    </section>
  )
}

export function WordProgress({ progress }: { progress: Progress }) {
  const words = units.flatMap((u) => u.lessons).flatMap((l) => l.words)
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
