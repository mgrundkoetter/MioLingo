import { useState } from 'react'
import type { Path, Topic } from '../content'
import { courseOf, topicOf } from '../core/path'
import type { Progress } from '../core/progress'
import { nextLesson, type SessionMode } from '../core/session'
import { BackLink } from './controls'

type Props = { path: Path; progress: Progress; onStart: (mode: SessionMode) => void; onChoose: (topic?: string) => void }

/** Verzeichnis der Themen unter den Namen aus dem Unterricht. */
export function TopicsView({ path, progress, onStart, onChoose }: Props) {
  const current = topicOf(path, progress)
  const [grade, setGrade] = useState(() => {
    const { units, topic } = courseOf(path, progress)
    const next = nextLesson(units, progress, topic)
    const holdsTopic = path.parts.find((p) => current && [...(p.grammar ?? []), ...(p.themes ?? [])].includes(current))
    return holdsTopic ?? path.parts.find((p) => p.units.some((u) => u.id === next?.unitId)) ?? path.parts[0]!
  })

  const list = (title: string, topics: Topic[]) => (
    <section>
      <h2>{title}</h2>
      <div className="rows">
        {topics.map((topic) => {
          const done = topic.lessons.filter((l) => progress.lessons[l.id])
          return (
            <details key={topic.id}>
              <summary>
                {topic.title}
                <span className="small count">{topic === current ? 'gerade dran' : `${done.length} von ${topic.lessons.length}`}</span>
              </summary>
              <ul className="rows">
                {topic.lessons.map((lesson) => (
                  <li key={lesson.id}>
                    <button onClick={() => onStart({ kind: 'lesson', lessonId: lesson.id })}>
                      <span>{lesson.rule.title}</span>
                      <span className="small">{progress.lessons[lesson.id] ? 'geschafft' : 'Lektion starten'}</span>
                    </button>
                  </li>
                ))}
              </ul>
              <div className="topic-actions">
                {topic !== current && (
                  <button className="btn primary" onClick={() => onChoose(topic.id)}>
                    Das machen wir gerade
                  </button>
                )}
                {done.length > 0 && (
                  <button className="btn" onClick={() => onStart({ kind: 'topic', lessons: done })}>
                    Für die Arbeit üben
                  </button>
                )}
              </div>
            </details>
          )
        })}
      </div>
    </section>
  )

  return (
    <main className="page">
      <header className="hero">
        <BackLink />
        <div>
          <h1>Was macht ihr gerade?</h1>
          <p>Tipp auf ein Thema aus dem Unterricht. Du kannst es jederzeit wechseln.</p>
        </div>
      </header>
      <div className="grades" role="group" aria-label="Klasse">
        {path.parts.map((p) => (
          <button key={p.title} className="chip" aria-pressed={p === grade} onClick={() => setGrade(p)}>
            {p.title}
          </button>
        ))}
      </div>
      <div className="sides" key={grade.title}>
        <div>{list('Grammatik', grade.grammar ?? [])}</div>
        <div>
          {list('Themen', grade.themes ?? [])}
          {current && (
            <button className="link" onClick={() => onChoose()}>
              Der Reihe nach lernen
            </button>
          )}
          {path.source && (
            <p className="small">
              Nach dem{' '}
              <a className="link" href={path.source.url} target="_blank" rel="noreferrer">
                {path.source.title}
              </a>
              . {path.note} Die Texte sind eigene und stammen aus keinem Schulbuch.
            </p>
          )}
        </div>
      </div>
    </main>
  )
}
