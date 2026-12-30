import { voiceOf } from '#sprache/cast.mjs'
import { useCallback, useEffect, useRef, useState } from 'react'
import { NARRATOR, sceneLines, units, type Scene, type Voice } from '../content'
import type { Progress } from '../core/progress'
import { heardScenes } from '../core/session'
import { clearPlayer, controlPlayer, joinAudio, onPlayer, pausePlayer, playJoined, playerTime, resumePlayer, seekPlayer, stopAudio, unlockAudio, type Joined } from '../platform/audio'
import { BackLink, SoundError } from './controls'
import { Figure } from './Figure'
import { LineText } from './LineText'
import { portraitOf } from './portrait'
import { SCENE_NAMES } from './sceneNames'
import { language } from '../language'

const unitTitle = (scene: Scene) => units.find((u) => u.id === scene.unitId)!.title

/** Wer im Stück zu hören ist. Fremde bekommen kein Gesicht. */
function speakerOf(scene: Scene): Voice | undefined {
  if (scene.kind === 'dialog') return scene.partner
  if (scene.kind === 'listening') return scene.figure
  return scene.kind === 'reading' ? voiceOf(scene.id.replace('/', '.')) : NARRATOR
}

/** Bekannte Texte am Stück, ohne Aufgabe. Jedes Stück ist eine einzige Tondatei, damit es bei gesperrtem Bildschirm weiterläuft. */
export function ListenView({ progress }: { progress: Progress }) {
  const [scenes] = useState(() => heardScenes(units, progress))
  const [at, setAt] = useState<number>()
  const [playing, setPlaying] = useState(false)
  const [line, setLine] = useState(0)
  const [showText, setShowText] = useState(false)
  const [literally, setLiterally] = useState(false)
  const [failed, setFailed] = useState(false)
  const joined = useRef(new Map<number, Promise<Joined>>())
  const starts = useRef<number[]>([])
  const gallery = useRef<HTMLDivElement>(null)
  const portraits = useRef(new Map<string, string>())
  const [speakers] = useState(() => [...new Set(scenes.flatMap((scene) => speakerOf(scene) ?? []))])

  // Vorab, damit das Bild auch beim Wechsel im Hintergrund bereitliegt.
  useEffect(() => {
    speakers.forEach((who, i) => {
      portraitOf(gallery.current!.children[i] as SVGSVGElement).then(
        (picture) => portraits.current.set(who, picture),
        () => {},
      )
    })
  }, [speakers])

  const prepare = useCallback(
    (index: number) => {
      let piece = joined.current.get(index)
      if (!piece) {
        piece = joinAudio(sceneLines(scenes[index]!).map((l) => l.audioId))
        piece.catch(() => joined.current.delete(index))
        joined.current.set(index, piece)
      }
      return piece
    },
    [scenes],
  )

  const start = useCallback(
    async (index: number) => {
      const scene = scenes[index]
      if (!scene) return
      setAt(index)
      setLine(0)
      setFailed(false)
      starts.current = []
      const ok = await playJoined(
        prepare(index).then((piece) => {
          starts.current = piece.starts
          return piece
        }),
        { title: scene.title, album: unitTitle(scene), picture: portraits.current.get(speakerOf(scene) ?? '') },
      )
      setFailed(!ok)

      // Liegt das nächste Stück bereit, geht es auch im Hintergrund ohne Wartezeit weiter.
      if (scenes[index + 1]) prepare(index + 1).catch(() => {})
    },
    [scenes, prepare],
  )

  useEffect(() => {
    const pieces = joined.current
    const removers = [
      onPlayer('play', () => setPlaying(true)),
      onPlayer('pause', () => setPlaying(false)),
      onPlayer('timeupdate', () => setLine(Math.max(0, starts.current.findLastIndex((s) => s <= playerTime() + 0.05)))),
    ]
    return () => {
      for (const remove of removers) remove()
      stopAudio()
      clearPlayer()
      for (const piece of pieces.values()) piece.then(({ url }) => URL.revokeObjectURL(url)).catch(() => {})
      pieces.clear()
    }
  }, [])

  useEffect(() => {
    if (at === undefined) return
    const next = () => void start(at + 1)

    // Vor dem ersten Start endet auch der stille Ton, der das Abspielen freischaltet.
    const removeEnded = onPlayer('ended', () => starts.current.length && next())
    const release = controlPlayer({ next: scenes[at + 1] && next, previous: () => void start(Math.max(0, at - 1)) })
    return () => {
      removeEnded()
      release()
    }
  }, [at, scenes, start])

  const scene = at === undefined ? undefined : scenes[at]
  const choose = (index: number) => {
    unlockAudio()
    void start(index)
  }

  return (
    <main className="page">
      <header className="hero">
        <BackLink />
        <div>
          <h1>Hörmodus</h1>
          <p>Geschichten, Dialoge und Hörstücke, die du schon kennst. Einfach zuhören, zum Beispiel beim Spazieren.</p>
        </div>
      </header>

      {!scenes.length && <p>Hier sammelt sich alles, was du unter „Anwenden“ schon geschafft hast.</p>}

      <div className="sides">
        <div>
          {scenes.length > 0 && (
            <section className="listening-bar">
              <p className="strong" lang={scene ? language.code : undefined}>
                {scene?.title ?? (scenes.length === 1 ? 'Ein Stück' : `${scenes.length} Stücke`)}
              </p>
              <div className="player">
                <button className="btn" disabled={!at} onClick={() => choose(at! - 1)}>
                  Zurück
                </button>
                <button className="btn primary" onClick={() => (playing ? pausePlayer() : at === undefined ? choose(0) : void resumePlayer().then((ok) => setFailed(!ok)))}>
                  {playing ? 'Pause' : 'Abspielen'}
                </button>
                <button className="btn" disabled={at === undefined || at === scenes.length - 1} onClick={() => choose(at! + 1)}>
                  Weiter
                </button>
              </div>
              {scene && (
                <div className="links">
                  <button className="link" onClick={() => setShowText(!showText)}>
                    {showText ? 'Text verbergen' : 'Text mitlesen'}
                  </button>
                  {showText && (
                    <button className="link" onClick={() => setLiterally(!literally)}>
                      {literally ? 'Ganze Sätze' : 'Wort für Wort'}
                    </button>
                  )}
                </div>
              )}
              {failed && <SoundError />}
            </section>
          )}

          {scene && showText && (
            <ol className="rows story">
              {sceneLines(scene).map((l, i) => (
                <li key={l.audioId} className={line === i ? 'current' : ''}>
                  <button onClick={() => seekPlayer(starts.current[i] ?? 0)}>
                    <LineText line={l} literally={literally} />
                  </button>
                </li>
              ))}
            </ol>
          )}
        </div>
        <div>
          {scenes.length > 0 && (
            <section>
              <h2>Alle Stücke</h2>
              <ul className="rows story">
                {scenes.map((s, i) => (
                  <li key={s.id} className={at === i ? 'current' : ''}>
                    <button aria-current={at === i} onClick={() => choose(i)}>
                      <span className="strong">{s.title}</span>
                      <span className="small">
                        {SCENE_NAMES[s.kind]}, {unitTitle(s)}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
      </div>

      <div hidden ref={gallery}>
        {speakers.map((who) => (
          <Figure key={who} who={who} />
        ))}
      </div>
    </main>
  )
}
