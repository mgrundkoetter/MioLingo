import { readFileSync } from 'node:fs'
import { DatabaseSync, type SQLInputValue } from 'node:sqlite'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import worker, { type Env } from './worker'

const ORIGIN = 'https://app.example'
const ANNA = '11111111-1111-4111-8111-111111111111'
const BEN = '22222222-2222-4222-8222-222222222222'
const result = { device: ANNA, group: 'ABCDEFGH', name: 'Anna', language: 'it', week: '2026-12-28', level: 1, pairs: 40 }
const weekly = { device: ANNA, group: 'ABCDEFGH', name: 'Anna', week: '2026-12-28', days: 0b101, words: 12, streak: 9 }

let database: DatabaseSync
let env: Env

/** Führt das SQL des Dienstes in einem echten SQLite aus. */
function statement(sql: string, values: SQLInputValue[] = []): ReturnType<Env['DB']['prepare']> {
  return {
    bind: (...next) => statement(sql, next as SQLInputValue[]),
    run: async () => database.prepare(sql).run(...values),
    all: async <T>() => ({ results: database.prepare(sql).all(...values) as T[] }),
  }
}

beforeEach(() => {
  vi.useFakeTimers({ now: new Date('2026-12-30T12:00:00Z') })
  database = new DatabaseSync(':memory:')
  for (const file of ['0001_ergebnisse', '0002_wochen']) database.exec(readFileSync(new URL(`./migrations/${file}.sql`, import.meta.url), 'utf8'))
  env = { DB: { prepare: (sql) => statement(sql) }, LIMIT: { limit: async () => ({ success: true }) }, ORIGINS: `http://localhost,${ORIGIN}` }
})
afterEach(() => vi.useRealTimers())

const post = (path: string, body: unknown, origin = ORIGIN) =>
  worker.fetch(new Request(`https://dienst.example${path}`, { method: 'POST', body: typeof body === 'string' ? body : JSON.stringify(body), headers: { Origin: origin } }), env)
const list = async (device = ANNA, part = {}) => (await post('/liste', { device, group: 'ABCDEFGH', week: '2026-12-28', ...part })).json()

describe('Rangliste', () => {
  it('behält je Gerät das beste Ergebnis und zeigt keine Kennung', async () => {
    expect((await post('/melden', result)).status).toBe(204)
    await post('/melden', { ...result, pairs: 30, name: 'Änni' })
    await post('/melden', { ...result, device: BEN, name: 'Ben', language: 'en', pairs: 55 })
    expect(await list()).toEqual([
      { name: 'Ben', language: 'en', level: 1, pairs: 55, own: false, days: null, streak: null },
      { name: 'Änni', language: 'it', level: 1, pairs: 40, own: true, days: null, streak: null },
    ])
    expect(JSON.stringify(database.prepare('SELECT * FROM results').all())).not.toContain(ANNA)
  })

  it('trennt Gruppen und Wochen, zeigt aber alle Sprachen und Klassen', async () => {
    for (const part of [{}, { group: 'HGFEDCBA' }, { language: 'en' }, { week: '2026-12-21' }, { level: 2 }]) await post('/melden', { ...result, ...part })
    expect(await list()).toHaveLength(3)
    expect(await list(ANNA, { group: 'HGFEDCBA' })).toHaveLength(1)
  })

  it('löscht nur die Einträge des eigenen Geräts', async () => {
    await post('/melden', result)
    await post('/melden', { ...result, language: 'en' })
    await post('/melden', { ...result, device: BEN, name: 'Ben' })
    expect((await post('/loeschen', { device: ANNA })).status).toBe(204)
    expect(database.prepare('SELECT name FROM results').all()).toEqual([{ name: 'Ben' }])
  })

  it('gibt nur die eigenen Einträge heraus', async () => {
    await post('/melden', result)
    await post('/melden', { ...result, group: 'HGFEDCBA', language: 'en' })
    await post('/melden', { ...result, device: BEN, name: 'Ben' })
    const { device: _, ...entry } = result
    expect(await (await post('/auskunft', { device: ANNA })).json()).toEqual({ sprint: [{ ...entry, group: 'HGFEDCBA', language: 'en' }, entry], weeks: [] })
  })

  it('ersetzt den Stand der Woche und zeigt ihn auch im Sprint', async () => {
    expect((await post('/woche-melden', weekly)).status).toBe(204)
    await post('/woche-melden', { ...weekly, days: 0b111, words: 11, streak: 10 })
    await post('/woche-melden', { ...weekly, device: BEN, name: 'Ben' })
    await post('/woche-melden', { ...weekly, group: 'HGFEDCBA' })
    expect(await (await post('/woche', { device: ANNA, group: 'ABCDEFGH', week: '2026-12-28' })).json()).toEqual([
      { name: 'Ben', days: 5, words: 12, streak: 9, own: false },
      { name: 'Anna', days: 7, words: 11, streak: 10, own: true },
    ])
    await post('/melden', result)
    expect(await list()).toEqual([expect.objectContaining({ name: 'Anna', days: 7, streak: 10 })])
  })

  it('löscht den Stand der Woche allein oder mit allem', async () => {
    for (const device of [ANNA, BEN]) {
      await post('/melden', { ...result, device })
      await post('/woche-melden', { ...weekly, device })
    }
    const count = (table: string) => database.prepare(`SELECT COUNT(*) AS n FROM ${table}`).all()[0]!.n
    expect((await post('/woche-loeschen', { device: ANNA })).status).toBe(204)
    expect([count('results'), count('weeks')]).toEqual([2, 1])
    await post('/umbenennen', { device: BEN, name: 'Benno' })
    expect(database.prepare('SELECT name FROM weeks').all()).toEqual([{ name: 'Benno' }])
    await post('/loeschen', { device: BEN })
    expect([count('results'), count('weeks')]).toEqual([1, 0])
  })

  it.each([[{ days: 0 }], [{ days: 128 }], [{ words: -1 }], [{ words: 1001 }], [{ streak: 1.5 }], [{ week: '2026-12-07' }], [{ name: '<b>' }]])('lehnt die Woche %o ab', async (part) => {
    expect((await post('/woche-melden', { ...weekly, ...part })).status).toBe(400)
    expect(database.prepare('SELECT * FROM weeks').all()).toEqual([])
  })

  it('benennt nur die eigenen Einträge um', async () => {
    await post('/melden', result)
    await post('/melden', { ...result, device: BEN, name: 'Ben' })
    expect((await post('/umbenennen', { device: ANNA, name: '<b>' })).status).toBe(400)
    expect((await post('/umbenennen', { device: ANNA, name: 'Änni' })).status).toBe(204)
    expect(database.prepare('SELECT name FROM results ORDER BY name').all()).toEqual([{ name: 'Ben' }, { name: 'Änni' }])
  })

  it.each([
    [{ pairs: 151 }],
    [{ pairs: 0 }],
    [{ pairs: 1.5 }],
    [{ name: '  ' }],
    [{ name: '<b>Anna</b>' }],
    [{ name: 'A'.repeat(21) }],
    [{ group: 'abc' }],
    [{ level: 4 }],
    [{ week: '2026-12-29' }],
    [{ week: '2026-12-07' }],
    [{ week: '2027-01-04' }],
    [{ device: 'anna' }],
  ])('lehnt %o ab', async (part) => {
    expect((await post('/melden', { ...result, ...part })).status).toBe(400)
    expect(database.prepare('SELECT * FROM results').all()).toEqual([])
  })

  it('nimmt aus einer vollen Gruppe nur noch bessere Ergebnisse an', async () => {
    await post('/melden', result)
    const fill = database.prepare("INSERT INTO results VALUES ('ABCDEFGH', 'it', '2026-12-28', ?, 1, 'X', 1)")
    for (let i = 0; i < 99; i++) fill.run(`${i}`)
    await post('/melden', { ...result, device: BEN, name: 'Ben' })
    await post('/melden', { ...result, pairs: 60 })
    const entries = (await list()) as { name: string; pairs: number }[]
    expect(entries).toHaveLength(100)
    expect(entries[0]).toMatchObject({ name: 'Anna', pairs: 60 })
  })

  it('räumt alte Wochen weg', async () => {
    for (const week of ['2026-12-07', '2026-12-14', '2026-12-28']) database.prepare("INSERT INTO results VALUES ('ABCDEFGH', 'it', ?, 'x', 1, 'X', 1)").run(week)
    for (const week of ['2026-12-07', '2026-12-28']) database.prepare("INSERT INTO weeks VALUES ('ABCDEFGH', ?, 'x', 'X', 1, 1, 1)").run(week)
    await worker.scheduled(undefined, env)
    expect(database.prepare('SELECT week FROM results ORDER BY week').all()).toEqual([{ week: '2026-12-14' }, { week: '2026-12-28' }])
    expect(database.prepare('SELECT week FROM weeks').all()).toEqual([{ week: '2026-12-28' }])
  })

  it('weist Fremdes zurück und meldet Störungen', async () => {
    expect((await post('/melden', result, 'https://fremd.example')).status).toBe(403)
    expect((await post('/anderes', result)).status).toBe(404)
    expect((await post('/melden', '{')).status).toBe(400)
    const response = await post('/melden', result)
    expect(response.headers.get('Access-Control-Allow-Origin')).toBe(ORIGIN)
    env.LIMIT.limit = async () => ({ success: false })
    expect((await post('/melden', result)).status).toBe(429)
    env.LIMIT.limit = async () => ({ success: true })
    database.exec('DROP TABLE results')
    expect((await post('/melden', result)).status).toBe(503)
  })
})
