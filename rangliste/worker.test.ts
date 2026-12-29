import { readFileSync } from 'node:fs'
import { DatabaseSync, type SQLInputValue } from 'node:sqlite'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import worker, { type Env } from './worker'

const ORIGIN = 'https://app.example'
const ANNA = '11111111-1111-4111-8111-111111111111'
const BEN = '22222222-2222-4222-8222-222222222222'
const result = { device: ANNA, group: 'ABCDEFGH', name: 'Anna', language: 'it', week: '2026-12-28', level: 1, pairs: 40 }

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
  database.exec(readFileSync(new URL('./migrations/0001_ergebnisse.sql', import.meta.url), 'utf8'))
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
      { name: 'Ben', language: 'en', level: 1, pairs: 55, own: false },
      { name: 'Änni', language: 'it', level: 1, pairs: 40, own: true },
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
    expect(await (await post('/auskunft', { device: ANNA })).json()).toEqual([{ ...entry, group: 'HGFEDCBA', language: 'en' }, entry])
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
    await worker.scheduled(undefined, env)
    expect(database.prepare('SELECT week FROM results ORDER BY week').all()).toEqual([{ week: '2026-12-14' }, { week: '2026-12-28' }])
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
