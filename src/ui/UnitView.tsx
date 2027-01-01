import { unitScenes, type Scene, type Unit } from '../content'
import { CELLS, laidCells, practiceTiles } from '../core/picture'
import type { Progress } from '../core/progress'
import { openScenes, type SessionMode } from '../core/session'
import { LessonTile } from './Tile'
import { Picture, PictureTitle } from './Picture'
import { RuleBody } from './RuleBody'
import { BackLink } from './controls'
import { SCENE_NAMES } from './sceneNames'
import { language } from '../language'

type Props = { unit: Unit; progress: Progress; onStart: (mode: SessionMode) => void }

const OPENS: Partial<Record<Scene['kind'], string>> = { dialog: 'Nach drei Lektionen offen', roleplay: 'Nach dem Dialog offen' }

export function UnitView({ unit, progress, onStart }: Props) {
  const open = openScenes(unit, progress)
  const laid = laidCells(unit, progress)
  const complete = unit.lessons.every((l) => progress.lessons[l.id])

  return (
    <main className="page">
      <header className="hero">
        <BackLink />
        <div>
          <h1>{unit.title}</h1>
          <p>{unit.subtitle}</p>
        </div>
      </header>
      <div className="sides">
        <div>
          <section className="bleed">
            <Picture unit={unit} progress={progress} />
            {laid < CELLS ? <p className="small">{laid} von {CELLS} Fliesen. Jede Lektion und jede Übung unter „Anwenden“ legt eine, die übrigen {practiceTiles(unit)} legst du mit Üben und Wiederholen.</p> : <PictureTitle unit={unit} progress={progress} />}
          </section>

          {!complete && (
            <section>
              <p>Das meiste sitzt noch? Ein kurzer Test entscheidet, ob du diese Einheit überspringen kannst.</p>
              <button className="btn" onClick={() => onStart({ kind: 'test', unitId: unit.id })}>
                Kann ich schon
              </button>
            </section>
          )}
        </div>
        <div>
          <section>
            <h2>Lektionen</h2>
            <ul className="rows">
              {unit.lessons.map((lesson) => {
                const done = !!progress.lessons[lesson.id]
                return (
                  <li key={lesson.id}>
                    <button className="lesson" onClick={() => onStart({ kind: 'lesson', lessonId: lesson.id })}>
                      <LessonTile unitId={unit.id} number={lesson.number} painted={done} />
                      <span>
                        <span className="strong">Lektion {lesson.number}</span>
                        {done && <span className="small"> geschafft</span>}
                        <span className="foreign" lang={language.code}>
                          {lesson.words.map((w) => w.text).join(', ')}
                        </span>
                      </span>
                    </button>
                  </li>
                )
              })}
            </ul>
          </section>

          <section>
            <h2>Anwenden</h2>
            <ul className="rows">
              {unitScenes(unit).map((scene) => (
                <li key={scene.id}>
                  <button disabled={!open.includes(scene)} onClick={() => onStart({ kind: 'scene', sceneId: scene.id })}>
                    <span>
                      <span className="strong">{SCENE_NAMES[scene.kind]}</span>
                      {progress.lessons[scene.id] && <span className="small"> geschafft</span>}
                    </span>
                    <span className="small">
                      {open.includes(scene) ? scene.title : (OPENS[scene.kind] ?? 'Nach allen Lektionen offen')}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </section>

          <section>
            <h2>Grammatik</h2>
            <div className="rows">
              {unit.lessons.map(({ rule }) => (
                <details key={rule.id}>
                  <summary>{rule.title}</summary>
                  <RuleBody rule={rule} />
                </details>
              ))}
            </div>
          </section>
        </div>
      </div>
    </main>
  )
}
