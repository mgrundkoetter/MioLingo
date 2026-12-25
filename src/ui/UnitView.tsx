import type { Unit } from '../content'
import type { Progress } from '../core/progress'
import { BackLink } from './controls'

type Props = { unit: Unit; progress: Progress; onStart: (lessonId: string) => void }

export function UnitView({ unit, progress, onStart }: Props) {
  return (
    <main className="page">
      <BackLink />
      <header>
        <h1>{unit.title}</h1>
        <p>{unit.subtitle}</p>
      </header>

      <section>
        <h2>Lektionen</h2>
        <ul className="rows">
          {unit.lessons.map((lesson) => (
            <li key={lesson.id}>
              <button onClick={() => onStart(lesson.id)}>
                <span className="strong">Lektion {lesson.number}</span>
                <span lang="it">{lesson.words.map((w) => w.it).join(', ')}</span>
                {progress.lessons[lesson.id] && <span className="small">Abgeschlossen</span>}
              </button>
            </li>
          ))}
        </ul>
      </section>

      <section className="tips">
        <h2>Grammatik</h2>
        {unit.tips.map((tip) => (
          <article className="tile" key={tip.title}>
            <h3>{tip.title}</h3>
            <p>{tip.text}</p>
            <dl className="examples">
              {tip.examples.map((example) => (
                <div key={example.it}>
                  <dt lang="it">{example.it}</dt>
                  <dd>{example.de}</dd>
                </div>
              ))}
            </dl>
          </article>
        ))}
      </section>
    </main>
  )
}
