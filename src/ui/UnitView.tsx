import type { Unit } from '../content'
import type { Progress } from '../core/progress'
import { LessonTile, Panel } from './Maiolica'
import { BackLink } from './controls'

type Props = { unit: Unit; progress: Progress; onStart: (lessonId: string) => void }

export function UnitView({ unit, progress, onStart }: Props) {
  return (
    <main className="page">
      <header className="hero">
        <BackLink />
        <div>
          <h1>{unit.title}</h1>
          <p>{unit.subtitle}</p>
        </div>
      </header>
      <div className="bleed">
        <Panel unit={unit} progress={progress} />
      </div>

      <section>
        <h2>Lektionen</h2>
        <ul className="rows">
          {unit.lessons.map((lesson) => {
            const done = !!progress.lessons[lesson.id]
            return (
              <li key={lesson.id}>
                <button className="lesson" onClick={() => onStart(lesson.id)}>
                  <LessonTile unitId={unit.id} number={lesson.number} painted={done} />
                  <span>
                    <span className="strong">Lektion {lesson.number}</span>
                    {done && <span className="small"> geschafft</span>}
                    <span className="italian" lang="it">
                      {lesson.words.map((w) => w.it).join(', ')}
                    </span>
                  </span>
                </button>
              </li>
            )
          })}
        </ul>
      </section>

      <section>
        <h2>Grammatik</h2>
        <div className="rows">
          {unit.tips.map((tip) => (
            <details key={tip.title}>
              <summary>{tip.title}</summary>
              <p>{tip.text}</p>
              <dl className="examples">
                {tip.examples.map((example) => (
                  <div key={example.it}>
                    <dt className="italian" lang="it">
                      {example.it}
                    </dt>
                    <dd>{example.de}</dd>
                  </div>
                ))}
              </dl>
            </details>
          ))}
        </div>
      </section>
    </main>
  )
}
