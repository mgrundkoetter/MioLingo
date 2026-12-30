import { addDays } from '../src/core/dates'
import { deleteSchema, listSchema, renameSchema, reportSchema, weekSchema, weekStart } from '../src/core/leaderboard'

type Statement = { bind(...values: unknown[]): Statement; run(): Promise<unknown>; all<T>(): Promise<{ results: T[] }> }

export type Env = {
  DB: { prepare(sql: string): Statement }
  LIMIT: { limit(options: { key: string }): Promise<{ success: boolean }> }

  /** Adressen, von denen die App kommen darf, mit Komma getrennt */
  ORIGINS: string
}

/** Wochen, die nach ihrem Ende noch gespeichert bleiben. So lange nimmt der Dienst auch verspätete Ergebnisse an. */
const KEPT_WEEKS = 2

const TABLES = ['results', 'weeks']

const MAX_ENTRIES = 100
const MAX_BODY = 1000

const today = () => new Date().toISOString().slice(0, 10)
const oldestWeek = () => addDays(weekStart(today()), -7 * KEPT_WEEKS)

/** Gespeichert wird nur die Prüfsumme. Mit der Kennung selbst lassen sich Einträge löschen, sie verlässt das Gerät sonst nie. */
async function hash(device: string) {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(device))
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, '0')).join('')
}

/** In östlichen Zeitzonen beginnt die Woche vor der UTC-Zeit. */
const isOpen = (week: string) => week >= oldestWeek() && week <= addDays(today(), 1)

async function report(body: unknown, device: string, { DB }: Env) {
  const { group, language, week, level, name, pairs } = reportSchema.parse(body)
  if (!isOpen(week)) return new Response(null, { status: 400 })
  await DB.prepare(
    `INSERT INTO results (group_code, language, week, device, level, name, pairs)
     SELECT ?1, ?2, ?3, ?4, ?5, ?6, ?7
     WHERE (SELECT COUNT(*) FROM results WHERE group_code = ?1 AND language = ?2 AND week = ?3) < ?8
       OR EXISTS (SELECT 1 FROM results WHERE group_code = ?1 AND language = ?2 AND week = ?3 AND device = ?4 AND level = ?5)
     ON CONFLICT DO UPDATE SET name = excluded.name, pairs = MAX(pairs, excluded.pairs)`,
  )
    .bind(group, language, week, device, level, name, pairs, MAX_ENTRIES)
    .run()
  return new Response(null, { status: 204 })
}

async function list(body: unknown, device: string, { DB }: Env) {
  const { group, week } = listSchema.parse(body)
  const { results } = await DB.prepare(
    `SELECT r.name, r.language, r.level, r.pairs, r.device = ?3 AS own, w.days, w.streak
     FROM results r LEFT JOIN weeks w ON w.group_code = r.group_code AND w.week = r.week AND w.device = r.device
     WHERE r.group_code = ?1 AND r.week = ?2 ORDER BY r.pairs DESC`,
  )
    .bind(group, week, device)
    .all<{ own: number }>()
  return Response.json(results.map((entry) => ({ ...entry, own: !!entry.own })))
}

/** Die App meldet immer den ganzen Stand der Woche. Er ersetzt den alten, denn vergessene Wörter zählen nicht mehr. */
async function reportWeek(body: unknown, device: string, { DB }: Env) {
  const { group, week, name, days, words, streak } = weekSchema.parse(body)
  if (!isOpen(week)) return new Response(null, { status: 400 })
  await DB.prepare(
    `INSERT INTO weeks (group_code, week, device, name, days, words, streak)
     SELECT ?1, ?2, ?3, ?4, ?5, ?6, ?7
     WHERE (SELECT COUNT(*) FROM weeks WHERE group_code = ?1 AND week = ?2) < ?8
       OR EXISTS (SELECT 1 FROM weeks WHERE group_code = ?1 AND week = ?2 AND device = ?3)
     ON CONFLICT DO UPDATE SET name = excluded.name, days = excluded.days, words = excluded.words, streak = excluded.streak`,
  )
    .bind(group, week, device, name, days, words, streak, MAX_ENTRIES)
    .run()
  return new Response(null, { status: 204 })
}

async function listWeek(body: unknown, device: string, { DB }: Env) {
  const { group, week } = listSchema.parse(body)
  const { results } = await DB.prepare('SELECT name, days, words, streak, device = ?3 AS own FROM weeks WHERE group_code = ?1 AND week = ?2 ORDER BY words DESC')
    .bind(group, week, device)
    .all<{ own: number }>()
  return Response.json(results.map((entry) => ({ ...entry, own: !!entry.own })))
}

async function removeWeeks(_: unknown, device: string, { DB }: Env) {
  await DB.prepare('DELETE FROM weeks WHERE device = ?1').bind(device).run()
  return new Response(null, { status: 204 })
}

/** Alles, was zu einem Gerät gespeichert ist */
async function own(_: unknown, device: string, { DB }: Env) {
  const sprint = await DB.prepare('SELECT group_code AS "group", language, week, level, name, pairs FROM results WHERE device = ?1 ORDER BY week, language, level').bind(device).all()
  const weeks = await DB.prepare('SELECT group_code AS "group", week, name, days, words, streak FROM weeks WHERE device = ?1 ORDER BY week').bind(device).all()
  return Response.json({ sprint: sprint.results, weeks: weeks.results })
}

async function rename(body: unknown, device: string, { DB }: Env) {
  const { name } = renameSchema.parse(body)
  for (const table of TABLES) await DB.prepare(`UPDATE ${table} SET name = ?2 WHERE device = ?1`).bind(device, name).run()
  return new Response(null, { status: 204 })
}

async function remove(_: unknown, device: string, { DB }: Env) {
  for (const table of TABLES) await DB.prepare(`DELETE FROM ${table} WHERE device = ?1`).bind(device).run()
  return new Response(null, { status: 204 })
}

const ACTIONS: Record<string, typeof report> = {
  '/melden': report,
  '/liste': list,
  '/woche-melden': reportWeek,
  '/woche': listWeek,
  '/woche-loeschen': removeWeeks,
  '/auskunft': own,
  '/umbenennen': rename,
  '/loeschen': remove,
}

async function answer(request: Request, env: Env): Promise<Response> {
  const action = ACTIONS[new URL(request.url).pathname]
  if (!action) return new Response(null, { status: 404 })
  if (request.method !== 'POST') return new Response(null, { status: 405 })
  if (Number(request.headers.get('Content-Length')) > MAX_BODY) return new Response(null, { status: 413 })

  try {
    const body: unknown = JSON.parse(await request.text())
    const device = await hash(deleteSchema.parse(body).device)
    if (!(await env.LIMIT.limit({ key: device })).success) return new Response(null, { status: 429 })
    return await action(body, device, env)
  } catch (error) {
    const invalid = error instanceof SyntaxError || (error instanceof Error && error.name === 'ZodError')
    return new Response(null, { status: invalid ? 400 : 503 })
  }
}

export default {
  async fetch(request: Request, env: Env) {
    const origin = request.headers.get('Origin') ?? ''
    if (!env.ORIGINS.split(',').includes(origin)) return new Response(null, { status: 403 })
    const response = await answer(request, env)
    response.headers.set('Access-Control-Allow-Origin', origin)
    response.headers.set('Vary', 'Origin')
    response.headers.set('Cache-Control', 'no-store')
    return response
  },

  async scheduled(_: unknown, { DB }: Env) {
    for (const table of TABLES) await DB.prepare(`DELETE FROM ${table} WHERE week < ?1`).bind(oldestWeek()).run()
  },
}
