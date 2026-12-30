import { useCallback, useEffect, useState, type ReactNode } from 'react'
import { apps } from '../apps'
import { CLASSES, ranked, weekStart, type Member, type WeekEntry } from '../core/leaderboard'
import { activeDays, currentStreak, dayCount, groupGoal, weekScore } from '../core/week'
import { loadEntries, loadWeek } from '../platform/leaderboard'
import { useToday } from './hooks'
import { StreakBadge } from './StreakBadge'
import { Tile } from './Tile'

function Flag({ code }: { code: string }) {
  const app = apps.find((a) => a.code === code)
  return (
    app && (
      <span role="img" aria-label={app.language}>
        {app.flag}
      </span>
    )
  )
}

const Days = ({ days }: { days: number }) => (
  <span role="img" aria-label={`An ${dayCount(days)} von 7 Tagen geübt`} className="days">
    {activeDays(days).map((active, i) => (
      <i key={i} className={active ? 'active' : ''} />
    ))}
  </span>
)

type RowProps = { rank: number; name: string; own: boolean; days?: number | null; streak?: number | null; value: number; children?: ReactNode }

function Row({ rank, name, own, days, streak, value, children }: RowProps) {
  const today = useToday()
  const current = days ? currentStreak({ days, streak: streak ?? 0 }, weekStart(today), today) : 0
  return (
    <li className={own ? 'own' : ''}>
      <span>{rank}.</span>
      <span className="who">
        <span>
          {name}
          {own && ' (du)'} {children}
        </span>
        {!!days && <Days days={days} />}
      </span>
      {current > 0 && <StreakBadge days={current} />}
      <span className="value">{value}</span>
    </li>
  )
}

/** Lädt eine Liste und bietet bei einer Störung einen neuen Versuch an. */
function Loaded<T>({ load, children }: { load: () => Promise<T>; children: (data: T) => ReactNode }) {
  const [data, setData] = useState<T>()
  const [failed, setFailed] = useState(false)
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    let current = true
    load().then(
      (loaded) => current && setData(loaded),
      () => current && setFailed(true),
    )
    return () => void (current = false)
  }, [load, attempt])

  if (failed) {
    return (
      <>
        <p role="alert">Die Rangliste ist gerade nicht erreichbar. Deine Ergebnisse werden später gemeldet.</p>
        <button
          className="btn"
          onClick={() => {
            setFailed(false)
            setAttempt(attempt + 1)
          }}
        >
          Noch einmal versuchen
        </button>
      </>
    )
  }
  return data === undefined ? <p role="status">Rangliste wird geladen …</p> : children(data)
}

/** Sprint dieser Woche in allen Sprachen, die eigene Klasse zuerst. */
export function SprintRanking({ member, level }: { member: Member; level: number }) {
  const load = useCallback(() => loadEntries(member), [member])
  return (
    <Loaded load={load}>
      {(entries) =>
        entries.length === 0 ? (
          <p>Diese Woche hat noch niemand gespielt.</p>
        ) : (
          CLASSES.toSorted((a, b) => Number(b.level === level) - Number(a.level === level)).map((c) => {
            const list = ranked(
              entries.filter((e) => e.level === c.level),
              (e) => e.pairs,
            )
            return (
              list.length > 0 && (
                <div key={c.level}>
                  <h3>{c.name}</h3>
                  <ol className="ranking">
                    {list.map((e, i) => (
                      <Row key={i} {...e} value={e.pairs}>
                        <Flag code={e.language} />
                      </Row>
                    ))}
                  </ol>
                </div>
              )
            )
          })
        )
      }
    </Loaded>
  )
}

const GOAL_TILES = 10

/** Jede Fliese steht für ein Zehntel des Ziels. */
function Goal({ entries }: { entries: WeekEntry[] }) {
  const { words, goal, reached } = groupGoal(entries)
  const laid = Math.min(GOAL_TILES, Math.floor((words / goal) * GOAL_TILES))
  return (
    <div className="goal">
      <div className="caption">
        <h3>Gemeinsames Ziel</h3>
        <span className="strong">
          {words} von {goal} Wörtern
        </span>
      </div>
      <div className="goal-tiles" aria-hidden="true">
        {Array.from({ length: GOAL_TILES }, (_, i) => (
          <Tile key={i} motif={0} painted={i < laid} inverse={i % 2 === 1 && i < laid} />
        ))}
      </div>
      {reached && <p className="small">{reached === goal ? `${goal} Wörter, mehr Ziele gibt es nicht!` : `${reached} habt ihr schon geschafft, das nächste Ziel ist ${goal}.`}</p>}
    </div>
  )
}

/** Gefestigte Wörter dieser Woche, alle Sprachen zusammen. */
export function WordRanking({ member }: { member: Member }) {
  const load = useCallback(() => loadWeek(member), [member])
  return (
    <Loaded load={load}>
      {(entries) =>
        entries.length === 0 ? (
          <p>Diese Woche hat noch niemand geübt.</p>
        ) : (
          <>
            <Goal entries={entries} />
            <ol className="ranking">
              {ranked(entries, weekScore).map((e, i) => (
                <Row key={i} {...e} value={e.words} />
              ))}
            </ol>
          </>
        )
      }
    </Loaded>
  )
}
