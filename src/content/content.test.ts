import { existsSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import audio from '../../content/audio.json'
import { tokens } from '../core/answer'
import { sources, unitItems, units } from './index'

const manifest: Record<string, { text: string } | undefined> = audio
const items = units.flatMap(unitItems)

describe('Inhalte', () => {
  it('haben eindeutige IDs', () => {
    expect(new Set(units.map((u) => u.id)).size).toBe(units.length)
    expect(new Set(items.map((i) => i.id)).size).toBe(items.length)
  })

  it.each(units.map((u) => [u.id, u] as const))('%s: Wortpaare sind innerhalb der Einheit eindeutig', (_, unit) => {
    const words = unit.lessons.flatMap((l) => l.words)
    expect(new Set(words.map((w) => w.it)).size).toBe(words.length)
    expect(new Set(words.map((w) => w.de)).size).toBe(words.length)
  })

  it.each(items.filter((i) => i.gap).map((i) => [i.id, i] as const))('%s: Lücke ist eindeutig', (_, item) => {
    const [answer, ...wrong] = item.gap!
    expect(tokens(item.it).filter((t) => t === answer)).toHaveLength(1)
    expect(wrong).not.toContain(answer)
  })

  it('begründen jede Lücke', () => {
    expect(items.filter((i) => i.gap && !i.why).map((i) => i.id)).toEqual([])
  })

  it('zeichnen italienische Wörter in Erklärungen paarig mit * aus', () => {
    const texts = [...items.map((i) => i.why ?? ''), ...units.flatMap((u) => u.lessons).flatMap(({ rule }) => [...rule.text, rule.note ?? ''])]
    expect(texts.filter((t) => t.split('*').length % 2 === 0)).toEqual([])
  })

  it('verweisen nur auf Regeln, die schon erklärt wurden', () => {
    const known = new Set<string>()
    for (const { rule, sentences } of sources.flatMap((u) => u.lessons)) {
      expect(known, 'doppelte Regel').not.toContain(rule.id)
      known.add(rule.id)
      for (const s of sentences) if (s.rule) expect(known, s.it).toContain(s.rule)
    }
  })

  it('haben aktuelle Audiodateien (sonst: npm run audio)', () => {
    const stale = items.filter((i) => manifest[i.id]?.text !== i.it || !existsSync(`public/audio/${i.id}.mp3`))
    expect(stale.map((i) => i.id)).toEqual([])
    expect(Object.keys(manifest)).toHaveLength(items.length)
  })
})
