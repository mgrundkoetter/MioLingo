import { useEffect, useState } from 'react'
import { apps } from '../apps'
import { CLASSES, ranked, type Entry, type Member } from '../core/leaderboard'
import { loadEntries } from '../platform/leaderboard'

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

/** Liste dieser Woche in allen Sprachen, die eigene Klasse zuerst. */
export function Ranking({ member, level }: { member: Member; level: number }) {
  const [entries, setEntries] = useState<Entry[]>()
  const [failed, setFailed] = useState(false)
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    let current = true
    loadEntries(member).then(
      (loaded) => current && setEntries(loaded),
      () => current && setFailed(true),
    )
    return () => void (current = false)
  }, [member, attempt])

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
  if (!entries) return <p role="status">Rangliste wird geladen …</p>
  if (!entries.length) return <p>Diese Woche hat noch niemand gespielt.</p>

  return CLASSES.toSorted((a, b) => Number(b.level === level) - Number(a.level === level)).map((c) => {
    const list = ranked(entries.filter((e) => e.level === c.level))
    return (
      list.length > 0 && (
        <div key={c.level}>
          <h3>{c.name}</h3>
          <ol className="ranking">
            {list.map((e, i) => (
              <li key={i} className={e.own ? 'own' : ''}>
                <span>{e.rank}.</span>
                <span>
                  {e.name}
                  {e.own && ' (du)'} <Flag code={e.language} />
                </span>
                <span>{e.pairs}</span>
              </li>
            ))}
          </ol>
        </div>
      )
    )
  })
}
