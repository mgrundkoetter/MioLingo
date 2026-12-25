import { units } from '../content'
import { weekOf, type Day } from '../core/dates'
import type { Progress } from '../core/progress'
import { isSecure } from '../core/srs'
import { streak } from '../core/streak'

const WEEKDAYS = ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So']

type Props = { progress: Progress; today: Day }

export function Week({ progress, today }: Props) {
  return (
    <ol className="week" aria-label="Diese Woche">
      {weekOf(today).map((day, i) => {
        const active = progress.days.includes(day)
        return (
          <li key={day} className={active ? 'active' : undefined} aria-current={day === today ? 'date' : undefined}>
            <span className="small">{WEEKDAYS[i]}</span>
            <span className="figure">{Number(day.slice(8))}</span>
            {active && <span className="visually-hidden">geübt</span>}
          </li>
        )
      })}
    </ol>
  )
}

export function Stats({ progress, today }: Props) {
  const words = units.flatMap((u) => u.lessons).flatMap((l) => l.words)
  const secure = words.filter((w) => progress.cards[w.id] && isSecure(progress.cards[w.id]!)).length
  const seen = words.filter((w) => progress.cards[w.id]).length
  const days = streak(progress.days, today)

  return (
    <dl className="stats">
      <div>
        <dt>{days === 1 ? 'Tag in Folge' : 'Tage in Folge'}</dt>
        <dd className="figure">{days}</dd>
      </div>
      <div>
        <dt>Wörter geübt</dt>
        <dd className="figure">{seen}</dd>
      </div>
      <div>
        <dt>Wörter sicher</dt>
        <dd className="figure">{secure}</dd>
      </div>
    </dl>
  )
}
