import { existsSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import audio from '#sprache/audio.json'
import { packDir } from '../../tools/pack.mjs'
import { tokens } from '../core/tokens'
import { isSentenceId } from '../core/week'
import { examAudio, exams, figures, paths, sceneLines, sources, unitAudio, unitItems, units, unitScenes, unitWords } from './index'

const manifest: Record<string, { text: string } | undefined> = audio
const items = units.flatMap(unitItems)

describe('Inhalte', () => {
  it('haben eindeutige IDs', () => {
    expect(new Set(units.map((u) => u.id)).size).toBe(units.length)
    expect(new Set(items.map((i) => i.id)).size).toBe(items.length)
  })

  it('verraten an der ID, ob es ein Satz ist', () => {
    expect(items.filter((i) => isSentenceId(i.id) !== (i.kind === 'sentence')).map((i) => i.id)).toEqual([])
  })

  it.each(units.map((u) => [u.id, u] as const))('%s: Wortpaare sind innerhalb der Einheit eindeutig', (_, unit) => {
    const words = unitWords(unit)
    expect(new Set(words.map((w) => w.text)).size).toBe(words.length)
    expect(new Set(words.map((w) => w.de)).size).toBe(words.length)
  })

  it.each(items.filter((i) => i.gap).map((i) => [i.id, i] as const))('%s: Lücke ist eindeutig', (_, item) => {
    const [answer, ...wrong] = item.gap!
    expect(tokens(item.text).filter((t) => t === answer)).toHaveLength(1)
    expect(wrong).not.toContain(answer)
  })

  it('begründen jede Lücke', () => {
    expect(items.filter((i) => i.gap && !i.why).map((i) => i.id)).toEqual([])
  })

  it('zeichnen fremde Wörter in Erklärungen paarig mit * aus', () => {
    const texts = [...units.map((u) => u.picture.about), ...items.map((i) => i.why ?? ''), ...units.flatMap((u) => u.dialog.turns).map((t) => t.why ?? ''), ...units.flatMap((u) => u.lessons).flatMap(({ rule }) => [...rule.text, rule.note ?? ''])]
    expect(texts.filter((t) => t.split('*').length % 2 === 0)).toEqual([])
  })

  it('haben in Dialogen und Fragen verschiedene Antworten', () => {
    const choices = units.flatMap((u) => [...u.dialog.turns.flatMap((t) => (t.options ? [t.options] : [])), ...[...u.story.questions, ...u.lessons.map((l) => l.discovery.question), u.listening.gist, ...u.listening.details, ...u.reading.questions].map((q) => q.options)]).concat(exams.flatMap((e) => e.listening.questions.map((q) => q.options)))
    expect(choices.filter((c) => new Set(c).size !== c.length)).toEqual([])
  })

  it('stellen Rätselfragen nur zu Sätzen der eigenen Lektion', () => {
    for (const [i, source] of sources.entries()) {
      for (const [j, { discover }] of source.lessons.entries()) {
        expect(units[i]!.lessons[j]!.discovery.items.length, source.id).toBe(discover.sentences.length)
      }
    }
  })

  it('übersetzen jedes Wort in Dialogen und Texten', () => {
    const count = (text?: string) => text?.split(' ').length
    for (const [i, { id, literal }] of sources.entries()) {
      const { dialog, story, listening, reading } = units[i]!
      expect([literal.dialog.length, literal.story.length, literal.listening.length, literal.reading.length], id).toEqual([dialog, story, listening, reading].map((s) => sceneLines(s).length))
      for (const line of [dialog, story, listening, reading].flatMap(sceneLines)) expect(count(line.literal), line.text).toBe(count(line.text))
    }
  })

  it('führen in Lesetexten nur Wörter ein, die es noch nicht gab', () => {
    const known = new Set(units.flatMap((u) => u.lessons).flatMap((l) => l.words).map((w) => w.text))
    expect(units.flatMap((u) => u.reading.words).filter((w) => known.has(w.text)).map((w) => w.id)).toEqual([])
  })

  it('haben je Stufe einen Test', () => {
    expect(exams.map((e) => e.stage)).toEqual([...new Set(units.filter((u) => !u.schoolOnly).map((u) => u.stage))])
  })

  it('haben je ein Bild', () => {
    expect(units.filter((u) => !existsSync(`${packDir()}pictures/${u.id}.svg`)).map((u) => u.id)).toEqual([])
  })

  it('haben ab Stufe 3 eine Sprechaufgabe', () => {
    expect(units.filter((u) => u.stage >= 3 && !u.tell).map((u) => u.id)).toEqual([])
  })

  it('verweisen nur auf Regeln, die schon erklärt wurden', () => {
    const rules = sources.flatMap((u) => u.lessons).map(({ rule }) => rule.id)
    expect(new Set(rules).size, 'doppelte Regel').toBe(rules.length)
    for (const path of paths) {
      const known = new Set<string>()
      for (const { rule, sentences } of path.units.flatMap((u) => u.lessons)) {
        known.add(rule.id)
        for (const s of sentences) if (s.rule) expect(known, `${path.id}: ${s.text}`).toContain(s.rule.id)
      }
    }
  })

  it('gehören zu einem Lernpfad, und jede Lektion der Schule steht im Verzeichnis der Themen', () => {
    expect(units.filter((u) => !paths.some((p) => p.units.includes(u))).map((u) => u.id)).toEqual([])
    for (const { topics, units } of paths.filter((p) => p.id === 'school')) {
      const listed = new Set(topics.flatMap((t) => t.lessons))
      expect(new Set(topics.map((t) => t.id)).size).toBe(topics.length)
      expect(topics.filter((t) => !t.lessons.length).map((t) => t.id)).toEqual([])
      expect(units.flatMap((u) => u.lessons).filter((l) => !listed.has(l)).map((l) => l.id)).toEqual([])
    }
  })

  it('haben aktuelle Audiodateien (sonst: npm run audio)', () => {
    const texts = new Map([
      ...items.map((i) => [i.id, i.text] as const),
      ...units.flatMap((u) => unitScenes(u).flatMap(sceneLines)).map((l) => [l.audioId, l.text] as const),
      ...exams.flatMap((e) => [e.listening, e.writing, e.speaking]).flatMap((part) => part.lines).map((l) => [l.audioId, l.text] as const),
      ...figures.map((f) => [f.audioId, f.text] as const),
    ])
    const ids = [...units.flatMap(unitAudio), ...exams.flatMap(examAudio), ...figures.map((f) => f.audioId)]
    expect(ids.filter((id) => manifest[id]?.text !== texts.get(id) || !existsSync(`${packDir()}public/audio/${id}.mp3`))).toEqual([])
    expect(Object.keys(manifest)).toHaveLength(ids.length)
  })
})
