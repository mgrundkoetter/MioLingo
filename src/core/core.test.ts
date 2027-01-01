import { readFileSync } from 'node:fs'
import { languages, packDir } from '../../tools/pack.mjs'
import { describe, expect, it } from 'vitest'
import { unitAudio, unitItems, units, unitScenes } from '../content'
import { checkAnswer, needsArticle } from './answer'
import { tokens } from './tokens'
import { addDays, toDay, weekOf } from './dates'
import { nearestIndex } from './flow'
import { hint, isSilent, rate } from './pronunciation'
import { cellOwners, CELLS, keepTiles, laidCells, layPractice, practiceTiles } from './picture'
import { EXAM_RATE, examScores, isExamOpen, type Skills } from './exam'
import { emptyProgress, finishSession, finishSprint, grade, parseProgress, passExam, skipUnits, type Progress } from './progress'
import { audioFrames, BYTES_PER_SECOND, joinClips } from './mp3'
import { addResult, levelOf, newGroup, ranked, readGroup, showGroup, weekStart } from './leaderboard'
import { seeded } from './random'
import { advance, answered, firstTry, newResults, startRun } from './run'
import { firstOpenUnit, placementSteps, heardScenes, buildSession, dueItems, nextUp, openScenes, trail, type Step } from './session'
import { entryUnit, isPlaced, place, startPlacement, testedUnit } from './placement'
import { MIN_WORDS, needsRefill, refill, solve, sprintDeck, sprintWords, startBoard, nextTier, tierOf } from './sprint'
import { isSecure, MAX_LEVEL, review } from './srs'
import { nextStreakTier, streak, streakTierOf } from './streak'
import { currentStreak, groupGoal, weekReport, weekScore } from './week'

const today = '2026-12-25'

describe('dates', () => {
  it('rechnet über Monats- und Jahresgrenzen', () => {
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01')
    expect(addDays('2028-03-01', -1)).toBe('2028-02-29')
  })
  it('nutzt die Ortszeit', () => {
    expect(toDay(new Date(2026, 0, 5, 23, 59))).toBe('2026-01-05')
  })
  it('beginnt die Woche am Montag', () => {
    expect(weekOf('2026-12-25')[0]).toBe('2026-12-21')
    expect(weekOf('2026-12-27')[0]).toBe('2026-12-21')
  })
})

describe('Stile', () => {
  it.each(languages)('verwenden nur Werte, die es gibt (%s)', (language) => {
    const files = [...['tokens', 'base', 'app'].map((f) => `src/styles/${f}.css`), `${packDir(language)}theme.css`]
    const css = files.map((f) => readFileSync(f, 'utf8')).join('\n')
    const defined = new Set([...css.matchAll(/(--[\w-]+)\s*:/g)].map((m) => m[1]))
    expect([...css.matchAll(/var\((--[\w-]+)/g)].map((m) => m[1]).filter((name) => !defined.has(name))).toEqual([])
  })
})

describe('Bilder', () => {
  const ids = (unit: (typeof units)[number]) => [...unit.lessons, ...unitScenes(unit)].map((part) => part.id)

  it('haben je eine Fliese für jede Lektion und Szene, der Rest ist zum Üben', () => {
    for (const unit of units) {
      const owners = cellOwners(unit)
      expect(owners).toHaveLength(CELLS)
      expect(new Set(owners).size).toBe(CELLS)
      expect(owners).toEqual(expect.arrayContaining(ids(unit)))
      expect(laidCells(unit, finishSession(emptyProgress(), ids(unit), today))).toBe(CELLS - practiceTiles(unit))
    }
  })
  it('werden mit Üben fertig, danach ist das nächste angefangene Bild dran', () => {
    const [first, second, third] = units
    let progress = finishSession(emptyProgress(), [...ids(first!), second!.lessons[0]!.id], today)
    for (let i = 0; i < practiceTiles(first!); i++) progress = layPractice(units, progress, [`${first!.id}.s01`]).progress
    expect(laidCells(first!, progress)).toBe(CELLS)
    const next = layPractice(units, progress, [`${first!.id}.s01`, `${third!.id}.s01`])
    expect(next.tile).toBe(`${second!.id}/practice-1`)
    expect(laidCells(second!, next.progress)).toBe(2)
    expect(layPractice(units, emptyProgress(), []).tile).toBeUndefined()
  })
  it('behalten beim Umstellen alter Lernstände alle Fliesen', () => {
    const [unit] = units
    const old = (parts: string[]) => ({ ...finishSession(emptyProgress(), parts, today), practice: undefined })
    expect(laidCells(unit!, keepTiles(units, old(ids(unit!))))).toBe(CELLS)
    expect(laidCells(unit!, keepTiles(units, old([unit!.lessons[0]!.id])))).toBe(4)
    const current = finishSession(emptyProgress(), ids(unit!), today)
    expect(keepTiles(units, current)).toBe(current)
  })
})

describe('needsArticle', () => {
  it('gilt nur für Wörter mit Artikel', () => {
    const check = (text: string, kind = 'word') => needsArticle({ kind, text })
    expect(['il conto', "l'acqua", 'lo zio', 'i genitori'].every((w) => check(w))).toBe(true)
    expect(['leggere', 'lunedì', 'un po\''].some((w) => check(w))).toBe(false)
    expect(check('Il pane è fresco.', 'sentence')).toBe(false)
  })
})

describe('mp3', () => {
  const file = (id: string) => new Uint8Array(readFileSync(`${packDir()}public/audio/${id}.mp3`))

  it('findet in jedem Clip nur Frames im erwarteten Format', () => {
    for (const id of units.flatMap(unitAudio)) {
      const frames = audioFrames(file(id))
      expect(frames.length % 144, id).toBe(0)
      for (let at = 0; at < frames.length; at += 144) if (frames[at] !== 0xff || frames[at + 1] !== 0xf3 || frames[at + 2]! >> 2 !== 0x19) throw new Error(`${id} bei ${at}`)
    }
  })
  it('nennt den Beginn jedes Clips', () => {
    const { parts, starts } = joinClips([file('al-bar.story-1'), file('al-bar.story-2')])
    expect(starts[0]).toBe(0)
    expect(starts[1]).toBe((parts[0]!.length + parts[1]!.length) / BYTES_PER_SECOND)
  })
})

describe('Einstufung', () => {
  /** Wer die ersten `known` Einheiten kann, bei Bedarf mit einem Fehler je Runde. */
  const run = (count: number, known: number, slips = false, start = 0) => {
    let p = startPlacement(count, start)
    let tasks = 0
    while (!isPlaced(p)) {
      p = place(p, `${testedUnit(p)}.${p.round.length}`, testedUnit(p) < known && !(slips && !p.round.length))
      tasks++
    }
    return { entry: entryUnit(p), tasks }
  }

  it('findet die erste Einheit, die nicht sitzt', () => {
    for (const count of [6, 18]) for (let known = 0; known < count; known++) expect(run(count, known).entry).toBe(known)
    expect(run(18, 18).entry).toBe(17)
  })
  it('braucht höchstens 15 Aufgaben', () => {
    for (let known = 0; known <= 18; known++) expect(run(18, known, true).tasks).toBeLessThanOrEqual(15)
  })
  it('stuft im Zweifel eine Einheit niedriger ein, aber nie unter das Geschaffte', () => {
    expect(run(18, 7, true).entry).toBe(6)
    expect(run(18, 0, true).entry).toBe(0)
    expect(run(18, 5, true, 5).entry).toBe(5)
    expect(run(18, 0, false, 5).entry).toBe(5)
  })
  it('hat in jeder Einheit drei verschiedene Aufgaben', () => {
    for (const unit of units) {
      const steps = placementSteps(unit, true, seeded(1))
      expect(new Set(steps.map((s) => s.item.id)).size).toBe(3)
      expect(steps.map((s) => (s.type === 'tiles' ? s.prompt : s.type))).toEqual(['text', 'gap', 'audio'])
    }
  })
  it('macht nur Geprüftes aus übersprungenen Einheiten zu Karten', () => {
    const [first, second, third] = units
    const id = (unit: typeof first) => unit!.lessons[0]!.sentences[0]!.id
    const after = skipUnits(emptyProgress(), [first!, second!], { [id(first)]: true, [id(second)]: false, [id(third)]: true }, today)
    expect(Object.keys(after.cards)).toEqual([id(first), id(second)])
    expect(firstOpenUnit(units, after)).toBe(2)
    expect(after.days).toEqual([])
  })
})

describe('Rangliste', () => {
  it('teilt gleiche Plätze und lässt danach einen aus', () => {
    const entries = [30, 50, 50, 10].map((pairs, i) => ({ name: `${i}`, language: 'it', level: 1, pairs, own: false }))
    expect(ranked(entries, (e) => e.pairs).map((e) => [e.name, e.rank])).toEqual([['1', 1], ['2', 1], ['0', 3], ['3', 4]])
  })
  it('liest Codes so, wie man sie abtippt', () => {
    const group = newGroup(new Uint8Array([0, 30, 31, 61, 100, 200, 254, 255]))
    expect(readGroup(` ${showGroup(group).toLowerCase()} `)).toBe(group)
    expect(readGroup('ABCD-EFG0')).toBeUndefined()
    expect(readGroup('ABC')).toBeUndefined()
  })
  it('hebt je Woche und Klasse nur das beste Ergebnis auf', () => {
    const result = { language: 'it', week: '2026-12-28', level: 1, pairs: 20 }
    const waiting = [{ ...result, pairs: 30 }, { ...result, level: 2 }].reduce(addResult, [result])
    expect(waiting).toEqual([{ ...result, pairs: 30 }, { ...result, level: 2 }])
    expect(addResult(waiting, { ...result, pairs: 5 })).toContainEqual({ ...result, pairs: 30 })
  })
  it('beginnt die Woche am Montag und kennt die Klassen', () => {
    expect(weekStart('2027-01-03')).toBe('2026-12-28')
    expect([10, 100, 101, 300, 301].map(levelOf)).toEqual([1, 1, 2, 2, 3])
  })
})

describe('Stand der Woche', () => {
  const card = (level: number, due: string) => ({ level, due })

  it('zählt Tage und frisch gefestigte Wörter über alle Sprachen', () => {
    const italian = { days: ['2026-12-20', '2026-12-21', '2026-12-25'], cards: { 'a.ciao': card(4, '2027-01-04'), 'a.s01': card(4, '2027-01-04'), 'a.alt': card(4, '2027-01-03'), 'a.neu': card(3, '2027-01-01') } }
    const english = { days: ['2026-12-21', '2026-12-24'], cards: { 'b.tea': card(4, '2027-01-08') } }
    expect(weekReport([italian, english], today)).toEqual({ week: '2026-12-21', days: 0b0011001, words: 2, streak: 2 })
    expect(weekReport([{ ...italian, days: ['2026-12-20'] }], today)).toBeUndefined()
  })
  it('zählt ein Wort an dem Tag, an dem es sicher wird', () => {
    let progress = emptyProgress()
    for (const day of ['2026-12-10', '2026-12-11', '2026-12-14', '2026-12-21']) progress = grade(progress, 'a.ciao', true, day)
    expect(weekReport([{ ...progress, days: ['2026-12-21'] }], today)?.words).toBe(1)
    expect(weekReport([{ ...grade(progress, 'a.ciao', false, today), days: ['2026-12-21'] }], today)?.words).toBe(0)
  })
  it('zeigt eine Serie nur, solange sie noch laufen kann', () => {
    const entry = { days: 0b0000101, streak: 9 }
    expect(['2026-12-23', '2026-12-25', '2026-12-26'].map((day) => currentStreak(entry, '2026-12-21', day))).toEqual([9, 9, 0])
  })
  it('stellt mehr Wörter immer vor mehr Tage', () => {
    expect(weekScore({ words: 1, days: 1 })).toBeGreaterThan(weekScore({ words: 0, days: 127 }))
    expect(weekScore({ words: 1, days: 3 })).toBeGreaterThan(weekScore({ words: 1, days: 64 }))
  })
  it('setzt der Gruppe nach jedem Ziel das nächste', () => {
    expect(groupGoal([])).toEqual({ words: 0, goal: 25, reached: undefined })
    expect(groupGoal([{ words: 20 }, { words: 5 }])).toEqual({ words: 25, goal: 50, reached: 25 })
    expect(groupGoal([{ words: 1200 }])).toEqual({ words: 1200, goal: 1000, reached: 1000 })
  })
  it('kennt die Stufen der Serie', () => {
    expect([2, 3, 29, 30, 400].map((days) => streakTierOf(days)?.name)).toEqual([undefined, 'Ton', 'Glasur', 'Kobalt', 'Goldmosaik'])
    expect([0, 3, 365].map((days) => nextStreakTier(days)?.name)).toEqual(['Ton', 'Terrakotta', undefined])
  })
})

describe('Paare-Sprint', () => {
  const progress = { ...emptyProgress(), lessons: Object.fromEntries(units[0]!.lessons.slice(0, 2).map((l) => [l.id, today])) }
  const words = sprintWords(units, progress)

  it('nimmt nur Wörter aus begonnenen Lektionen', () => {
    expect(words).toHaveLength(MIN_WORDS)
    expect(sprintWords(units, emptyProgress())).toEqual([])
  })
  it('zeigt immer fünf eindeutige Paare, auch wenn alle Wörter durch sind', () => {
    const rng = seeded(3)
    let board = startBoard(words, sprintDeck(words, progress, rng), rng)
    for (let i = 0; i < 60; i++) {
      const ids = board.text.map((s) => s.item.id)
      expect(board.de.map((s) => s.item.id).toSorted()).toEqual(ids.toSorted())
      expect(new Set(board.text.map((s) => s.item.text)).size).toBe(5)
      expect(new Set(board.text.map((s) => s.item.de)).size).toBe(5)
      board = solve(board, board.text.find((s) => !s.done)!.item.id)
      if (needsRefill(board)) board = refill(board, words, rng)
    }
    expect(board.solved).toBe(60)
  })
  it('füllt erst ab zwei gelösten Paaren nach und verrät sie nicht durch ihren Platz', () => {
    let crossed = 0
    for (let seed = 0; seed < 40; seed++) {
      const rng = seeded(seed)
      let board = startBoard(words, sprintDeck(words, progress, rng), rng)
      const first = board.text[0]!.item.id
      const second = board.text[1]!.item.id
      board = solve(board, first)
      expect(needsRefill(board)).toBe(false)
      const place = board.de.findIndex((s) => s.item.id === first)
      board = refill(solve(board, second), words, rng)
      if (board.text[0]!.item.id !== board.de[place]!.item.id) crossed++
    }
    expect(crossed).toBeGreaterThan(10)
    expect(crossed).toBeLessThan(30)
  })
  it('merkt sich nur bessere Ergebnisse und lässt den Rest in Ruhe', () => {
    const best = finishSprint(progress, 12)
    expect(best).toEqual({ ...progress, sprintBest: 12 })
    expect(finishSprint(best, 9)).toBe(best)
    expect(finishSprint(progress, 0)).toBe(progress)
    expect(parseProgress(JSON.stringify(best))).toEqual(best)
  })

  it('ordnet Ergebnisse den Stufen zu', () => {
    const steps = [0, 29, 30, 57, 70, 90, 120].map((pairs) => [tierOf(pairs)?.name, nextTier(pairs)?.name])
    expect(steps).toEqual([
      [undefined, 'Bronze'],
      [undefined, 'Bronze'],
      ['Bronze', 'Silber'],
      ['Silber', 'Gold'],
      ['Gold', 'Platin'],
      ['Platin', undefined],
      ['Platin', undefined],
    ])
  })
})

describe('checkAnswer', () => {
  it('ignoriert Großschreibung, Satzzeichen und typografische Apostrophe', () => {
    expect(checkAnswer('l’acqua è fredda', ["L'acqua è fredda."])).toBe('correct')
  })
  it('meldet fehlende Akzente getrennt', () => {
    expect(checkAnswer('la citta', ['la città'])).toBe('accent')
    expect(checkAnswer('un po', ["un po'"])).toBe('accent')
  })
  it('akzeptiert Varianten', () => {
    expect(checkAnswer('per favore il conto', ['Il conto, per favore.', 'Per favore, il conto.'])).toBe('correct')
  })
  it('erkennt falsche und leere Antworten', () => {
    expect(checkAnswer('parla', ['parlo'])).toBe('wrong')
    expect(checkAnswer('  ', ['parlo'])).toBe('wrong')
  })
  it('zerlegt Sätze ohne Satzzeichen', () => {
    expect(tokens("Dov'è, scusa?")).toEqual(["Dov'è", 'scusa'])
  })
})

describe('Aussprache', () => {
  it('stuft Wörter nach ihrem Abstand ein', () => {
    expect([0, -3, -4, -5, -9].map(rate)).toEqual(['clear', 'clear', 'unclear', 'unclear', 'missed'])
  })
  it('nennt schwache Wörter, ohne bei vielen eine Liste zu zeigen', () => {
    const words = (...scores: number[]) => ['Prendi', 'un', 'caffè?'].map((word, i) => ({ word, score: scores[i]! }))
    expect(hint(words(0, 0, 0))).toBe('Gut verstanden!')
    expect(hint(words(0, 0, -4))).toBe('Achte noch auf: caffè')
    expect(hint(words(-9, -9, 0))).toMatch('klang noch anders')
    expect(hint([])).toMatch('nichts gehört')
  })
  it('unterscheidet Stille von einer kurzen Äußerung', () => {
    const audio = new Float32Array(48_000).fill(0.001)
    expect(isSilent(audio)).toBe(true)
    expect(isSilent(audio.fill(0.1, 20_000, 24_000))).toBe(false)
  })
})

describe('nearestIndex', () => {
  const layout = { width: 210, gap: 10, rowHeight: 40 }

  it('findet Anfang, Mitte und Ende einer Zeile', () => {
    const at = (x: number) => nearestIndex([60, 60], 60, { x, y: 20 }, layout)
    expect([at(0), at(100), at(200)]).toEqual([0, 1, 2])
  })
  it('findet Plätze in der zweiten Zeile', () => {
    const at = (x: number, y: number) => nearestIndex([60, 60, 60, 60], 60, { x, y }, layout)
    expect([at(20, 70), at(100, 70), at(100, 20)]).toEqual([3, 4, 1])
  })
})

describe('review', () => {
  it('verlängert den Abstand bei fälligen Karten', () => {
    let card = review(undefined, true, today)
    expect(card).toEqual({ level: 1, due: '2026-12-26' })
    card = review(card, true, card.due)
    expect(card).toEqual({ level: 2, due: '2026-12-29' })
  })
  it('hebt die Stufe nicht vor dem Termin', () => {
    const card = { level: 2, due: '2026-12-29' }
    expect(review(card, true, today)).toEqual(card)
  })
  it('senkt bei Fehlern', () => {
    expect(review({ level: 6, due: today }, false, today).level).toBe(3)
    expect(review({ level: 1, due: today }, false, today).level).toBe(1)
  })
  it('bleibt auf der höchsten Stufe', () => {
    expect(review({ level: MAX_LEVEL, due: today }, true, today).level).toBe(MAX_LEVEL)
    expect(isSecure({ level: MAX_LEVEL, due: today })).toBe(true)
  })
})

describe('streak', () => {
  const back = (...n: number[]) => n.map((i) => addDays(today, -i))

  it('zählt ohne den heutigen Tag weiter', () => {
    expect(streak(back(1, 2, 3), today)).toBe(3)
    expect(streak(back(0, 1, 2), today)).toBe(3)
  })
  it('verzeiht einen Tag', () => {
    expect(streak(back(0, 1, 3, 4), today)).toBe(4)
    expect(streak(back(2, 3), today)).toBe(2)
  })
  it('endet bei zwei Lücken in Folge oder innerhalb einer Woche', () => {
    expect(streak(back(0, 3, 4), today)).toBe(1)
    expect(streak(back(0, 2, 4, 5), today)).toBe(2)
  })
  it('verzeiht nach sieben Tagen erneut', () => {
    expect(streak(back(0, 2, 3, 4, 5, 6, 7, 9), today)).toBe(8)
  })
  it('ist anfangs null', () => {
    expect(streak([], today)).toBe(0)
  })
})

const learned = (count: number, due = today): Progress => ({
  ...emptyProgress(),
  cards: Object.fromEntries(units.flatMap(unitItems).slice(0, count).map((i) => [i.id, { level: 1, due }])),
})
const types = (steps: Step[]) => steps.map((s) => s.type)

describe('buildSession', () => {
  const build = (progress: Progress, mode: Parameters<typeof buildSession>[3], seed = 1) =>
    buildSession(units, progress, today, mode, seeded(seed))

  it('beginnt mit der ersten Lektion', () => {
    const { steps, lesson } = build(emptyProgress(), { kind: 'daily' })
    expect(lesson?.id).toBe('conoscersi/1')
    expect(types(steps).slice(0, 4)).toEqual(['intro', 'pairs', 'discover', 'explain'])
  })
  it('mischt in jeder Lektion alle Übungstypen', () => {
    for (const { id } of units.flatMap((u) => u.lessons)) {
      const { steps } = build(emptyProgress(), { kind: 'lesson', lessonId: id })
      expect(new Set(types(steps)), id).toEqual(new Set(['intro', 'pairs', 'discover', 'explain', 'tiles', 'gap', 'speak']))
      expect(steps.some((s) => s.type === 'tiles' && s.prompt === 'audio'), id).toBe(true)
    }
  })
  it('fragt sichere Wörter einzeln ab und ordnet neue zu', () => {
    const words = units[0]!.lessons.flatMap((l) => l.words).slice(0, 8)
    const progress = { ...emptyProgress(), cards: Object.fromEntries(words.map((w, i) => [w.id, { level: i < 4 ? 1 : 3, due: today }])) }
    const { steps } = build(progress, { kind: 'review' })
    expect(types(steps)).toEqual(['pairs', 'speak', 'type', 'speak', 'type'])
    expect(steps[0]).toMatchObject({ graded: words.slice(0, 4).map((w) => w.id) })
    expect(steps[1]).toMatchObject({ recall: true })
  })
  it('bietet das Rollenspiel einige Tage nach dem Dialog an', () => {
    const [unit] = units
    const after = (days: number) => {
      const day = addDays(today, -days)
      return { ...emptyProgress(), lessons: Object.fromEntries([...unit!.lessons.slice(0, 3), unit!.dialog].map((l) => [l.id, day])) }
    }
    expect(openScenes(unit!, after(0)).map((s) => s.kind)).toEqual(['dialog', 'roleplay'])
    expect(build(after(2), { kind: 'daily' }).scene).toBeUndefined()
    expect(build(after(3), { kind: 'daily' }).scene?.kind).toBe('roleplay')
  })
  it('sammelt für den Hörmodus nur Bekanntes', () => {
    const [unit] = units
    const progress = finishSession(emptyProgress(), [unit!.story.id, unit!.roleplay.id], today)
    expect(heardScenes(units, progress)).toEqual([unit!.story])
  })
  it('stellt Wiederholungen vor die nächste Lektion', () => {
    const progress = finishSession(learned(11), ['conoscersi/1'], addDays(today, -1))
    const { steps, lesson } = build(progress, { kind: 'daily' })
    expect(lesson?.id).toBe('conoscersi/2')
    expect(types(steps).indexOf('intro')).toBeGreaterThan(0)
  })
  it('bringt auch bei großem Rückstand die nächste Lektion', () => {
    const progress = finishSession(learned(60), ['conoscersi/1'], today)
    expect(build(progress, { kind: 'daily' }).lesson?.id).toBe('conoscersi/2')
    expect(build(progress, { kind: 'review' }).lesson).toBeUndefined()
  })
  it('führt auf dem Weg durch die Einheit oder das gewählte Thema', () => {
    const [first, second] = units
    const progress = finishSession(emptyProgress(), first!.lessons.map((l) => l.id), today)
    expect(trail({ units, topic: [] }, emptyProgress())).toBe(first!.lessons)
    expect(trail({ units, topic: [] }, progress)).toBe(second!.lessons)
    const topic = [first!.lessons[0]!, second!.lessons[1]!]
    expect(trail({ units, topic }, progress)).toBe(topic)
    expect(trail({ units, topic: [] }, finishSession(progress, units.flatMap((u) => u.lessons).map((l) => l.id), today))).toEqual([])
  })
  it('wiederholt auch, wenn nichts fällig ist', () => {
    expect(build(learned(11, '2027-01-01'), { kind: 'review' }).steps.length).toBeGreaterThan(0)
  })
  it('füllt kleine Wortgruppen auf, ohne sie zu bewerten', () => {
    const progress = learned(16, '2027-01-01')
    progress.cards['conoscersi.ciao'] = { level: 1, due: today }
    const pairs = build(progress, { kind: 'review' }).steps[0]
    expect(pairs).toMatchObject({ type: 'pairs', graded: ['conoscersi.ciao'] })
    expect(pairs?.type === 'pairs' && pairs.items.length).toBe(5)
  })
  it('enthält in jeder Kachelübung die ganze Lösung', () => {
    for (const lesson of units.flatMap((u) => u.lessons)) {
      for (const step of build(emptyProgress(), { kind: 'lesson', lessonId: lesson.id }).steps) {
        if (step.type !== 'tiles') continue
        const pool = step.tiles.map((t) => t.toLowerCase())
        for (const token of tokens(step.item.text)) {
          const at = pool.indexOf(token.toLowerCase())
          expect(at, `${step.item.id}: ${token}`).toBeGreaterThanOrEqual(0)
          pool.splice(at, 1)
        }
      }
    }
  })
  it('übersetzt gut bekannte Sätze frei', () => {
    const progress = emptyProgress()
    for (const s of units[0]!.lessons.flatMap((l) => l.sentences)) progress.cards[s.id] = { level: 5, due: today }
    const { steps } = build(progress, { kind: 'review' })
    expect(types(steps)).not.toContain('tiles')
    expect(steps.some((s) => s.type === 'type' && s.prompt === 'text')).toBe(true)
  })
  it('öffnet Dialog, Geschichte und Hörstück mit dem Fortschritt und bietet sie einmal an', () => {
    const [unit] = units
    const after = (n: number) => finishSession(emptyProgress(), unit!.lessons.slice(0, n).map((l) => l.id), today)
    expect([2, 3, 5].map((n) => openScenes(unit!, after(n)).length)).toEqual([0, 1, 4])
    expect(types(build(after(3), { kind: 'daily' }).steps).at(-1)).toBe('dialog')
    expect(types(build(finishSession(after(3), [unit!.dialog.id], today), { kind: 'daily' }).steps)).not.toContain('dialog')
  })
  it('bietet ab Stufe 3 am Ende auch die Sprechaufgabe an', () => {
    const unit = units.find((u) => u.stage === 3)!
    const done = finishSession(emptyProgress(), unit.lessons.map((l) => l.id), today)
    expect(openScenes(unit, done).map((s) => s.kind)).toEqual(['dialog', 'story', 'listening', 'reading', 'tell'])
  })
  it('macht einen einzelnen gut bekannten Satz nicht immer zur Lückenübung', () => {
    const item = units[0]!.lessons.flatMap((l) => l.sentences).find((s) => s.gap)!
    const seen = [3, 4, 5, 6].map((level) => build({ ...emptyProgress(), cards: { [item.id]: { level, due: today } } }, { kind: 'review' }).steps[0]!.type)
    expect(new Set(seen).size).toBeGreaterThan(1)
  })
  it('prüft beim Überspringen Wörter und Sätze der Einheit', () => {
    const { steps, test } = build(emptyProgress(), { kind: 'test', unitId: 'famiglia' })
    expect(test?.id).toBe('famiglia')
    expect(types(steps).filter((t) => t === 'pairs')).toHaveLength(2)
    expect(steps).toHaveLength(12)
  })
  it('führt im Lesetext erst die Wörter ein und ersetzt damit die Lektion', () => {
    const [unit] = units
    const done = [...unit!.lessons, unit!.dialog, unit!.roleplay, unit!.story, unit!.listening].map((part) => part.id)
    const progress = finishSession(emptyProgress(), done, today)
    const { steps, lesson, scene } = build(progress, { kind: 'daily' })
    expect(scene).toBe(unit!.reading)
    expect(lesson).toBeUndefined()
    expect(types(steps)).toEqual(['intro', 'pairs', 'intro', 'pairs', 'reading'])
    expect(nextUp(units, finishSession(progress, [unit!.reading.id], today), today).lesson?.id).toBe(units[1]!.lessons[0]!.id)
  })
  it('drängt keine Lesetexte früher übersprungener Einheiten auf', () => {
    const [first, second] = units
    const all = [...unitScenes(first!).filter((s) => s.kind !== 'reading'), ...unitScenes(second!), ...first!.lessons, ...second!.lessons]
    const next = nextUp(units, finishSession(emptyProgress(), all.map((part) => part.id), today), today)
    expect(next.scene).toBeUndefined()
    expect(next.lesson?.id).toBe(units[2]!.lessons[0]!.id)
  })
  it('findet Fälliges nach Datum sortiert', () => {
    const progress = learned(3)
    progress.cards['conoscersi.piacere'] = { level: 1, due: '2026-12-01' }
    expect(dueItems(units, progress, today)[0]?.id).toBe('conoscersi.piacere')
  })
})

describe('Stufentest', () => {
  it('prüft Hören, Schreiben und Sprechen ohne doppelte Sätze', () => {
    for (const stage of [1, 2, 3, 4]) {
      const { steps, exam } = buildSession(units, emptyProgress(), today, { kind: 'exam', stage }, seeded(stage))
      expect(types(steps)[0]).toBe('exam-listening')
      expect(steps).toHaveLength(16)
      const ids = steps.flatMap((s) => ('item' in s ? [s.item] : []))
      expect(new Set(ids.map((i) => i.id)).size).toBe(13)
      expect(ids.every((i) => units.find((u) => u.id === i.unitId)!.stage === stage)).toBe(true)
      expect(examScores(exam!.skills, {}).map((s) => s.total)).toEqual([8, 8, 7])
    }
  })
  it('ist bestanden, wenn jeder Bereich reicht, und zählt Übersprungenes als falsch', () => {
    const skills: Skills = { a: 'listening', b: 'writing', c: 'writing', d: 'speaking' }
    expect(examScores(skills, { a: true, b: true, c: false, d: true }).map((s) => s.passed)).toEqual([true, 0.5 >= EXAM_RATE, true])
    expect(examScores(skills, { a: true, b: true, c: true }).map((s) => s.passed)).toEqual([true, true, false])
  })
  it('öffnet nach allen Lektionen einer Stufe', () => {
    const lessons = units.filter((u) => u.stage === 2).flatMap((u) => u.lessons).map((l) => l.id)
    expect(isExamOpen(units, 2, finishSession(emptyProgress(), lessons, today))).toBe(true)
    expect(isExamOpen(units, 2, finishSession(emptyProgress(), lessons.slice(1), today))).toBe(false)
  })
  it('behält den Tag des ersten Bestehens', () => {
    const passed = passExam(emptyProgress(), 1, today)
    expect(passExam(passed, 1, '2027-03-01')).toEqual(passed)
    expect(parseProgress(JSON.stringify(passed))).toEqual(passed)
  })
})

describe('run', () => {
  const { steps } = buildSession(units, emptyProgress(), today, { kind: 'daily' }, seeded(1))
  const single = steps.filter((s) => s.type === 'tiles').slice(0, 2)
  const id = single[0]!.type === 'tiles' ? single[0]!.item.id : ''

  it('stellt Fehler ans Ende und wertet nur den ersten Versuch', () => {
    let run = startRun(single)
    run = advance(run, { [id]: false })
    expect(run).toMatchObject({ done: 0, total: 2 })
    expect([answered(run), firstTry(run)]).toEqual([1, 0])
    expect(run.queue[1]).toBe(single[0])
    expect(newResults(run, { [id]: true })).toEqual([])
  })
  it('holt Fehler vor einem Dialog nach', () => {
    const scene: Step = { type: 'dialog', scene: units[0]!.dialog }
    const run = advance(startRun([...single, scene]), { [id]: false })
    expect(run.queue).toEqual([single[1], single[0], scene])
  })
  it('wiederholt im Test nichts', () => {
    const run = advance(startRun(single, false), { [id]: false })
    expect(run).toMatchObject({ done: 1, results: { [id]: false } })
    expect(run.queue).toHaveLength(1)
  })
  it('geht ohne Ergebnis weiter', () => {
    expect(advance(startRun(single), {})).toMatchObject({ done: 1, results: {} })
  })
})

describe('progress', () => {
  it('übersteht Export und Import', () => {
    const progress = finishSession(grade(emptyProgress(), 'conoscersi.ciao', true, today), ['conoscersi/1'], today)
    expect(parseProgress(JSON.stringify(progress))).toEqual(progress)
  })
  it('merkt sich beim Überspringen nur Geprüftes und behält Bekanntes', () => {
    const [unit] = units
    const [known, missed, passed] = unitItems(unit!)
    const before = { ...emptyProgress(), cards: { [known!.id]: { level: 6, due: '2027-02-01' } } }
    const after = skipUnits(before, [unit!], { [known!.id]: true, [missed!.id]: false, [passed!.id]: true }, today)
    expect(after.cards[known!.id]).toEqual(before.cards[known!.id])
    expect(after.cards[missed!.id]?.level).toBe(1)
    expect(after.cards[passed!.id]?.level).toBe(3)
    expect(Object.keys(after.cards)).toHaveLength(3)
    expect(Object.keys(after.lessons)).toEqual(unit!.lessons.map((l) => l.id))
  })
  it('bringt auch nach drei übersprungenen Einheiten weiter neue Lektionen', () => {
    let progress = emptyProgress()
    const answer = (steps: Step[]) => Object.fromEntries(steps.flatMap((s) => (s.type === 'pairs' ? s.graded : 'item' in s ? [s.item.id] : [])).map((id) => [id, true]))
    for (const unit of units.slice(0, 3)) {
      const { steps } = buildSession(units, progress, today, { kind: 'test', unitId: unit.id }, seeded(1))
      progress = skipUnits(progress, [unit], answer(steps), today)
    }
    const skipped = Object.keys(progress.lessons).length
    for (let i = 1; i <= 40; i++) {
      const day = addDays(today, i)
      const { steps, lesson, scene } = buildSession(units, progress, day, { kind: 'daily' }, seeded(i))
      for (const id of Object.keys(answer(steps))) progress = grade(progress, id, true, day)
      progress = finishSession(progress, [lesson, scene].flatMap((part) => part?.id ?? []), day)
    }
    expect(units.flatMap((u) => u.lessons).filter((l) => progress.lessons[l.id]).length - skipped).toBeGreaterThanOrEqual(14)
  })
  it('lehnt fremde Dateien ab', () => {
    expect(() => parseProgress('{"foo":1}')).toThrow()
    expect(() => parseProgress('kein json')).toThrow()
  })
  it('zählt einen Tag nur einmal', () => {
    expect(finishSession(finishSession(emptyProgress(), [], today), [], today).days).toEqual([today])
  })
})
