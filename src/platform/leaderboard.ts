import { apps } from '../apps'
import { toDay } from '../core/dates'
import { addResult, entriesSchema, weekEntriesSchema, weekStart, type Entry, type Member, type Result, type WeekEntry } from '../core/leaderboard'
import { weekReport } from '../core/week'
import { language } from '../language'
import { isSet, set } from './setting'
import { storedProgress } from './storage'

const SERVICE = import.meta.env.VITE_RANGLISTE

/** Verantwortlich für die gespeicherten Daten */
export const contact = import.meta.env.VITE_RANGLISTE_KONTAKT

export const hasLeaderboard = !!SERVICE && !!contact

// Name und Gruppe gelten für alle Sprachen im selben Speicher.
const MEMBER = 'lingo.rangliste'
const WAITING = 'lingo.rangliste.offen'

/** Zuletzt gemeldeter Stand der Woche. Nur Änderungen gehen an den Dienst. */
const REPORTED = 'lingo.rangliste.gemeldet'

const SHARE_WEEK = 'rangliste.woche'

const read = <T>(key: string): T | undefined => JSON.parse(localStorage.getItem(key) ?? 'null') ?? undefined

export const membership = () => (hasLeaderboard ? read<Member>(MEMBER) : undefined)

const waiting = () => read<Result[]>(WAITING) ?? []

/** Lerntage, Wörter und Serie teilt nur, wer zugestimmt hat. Wer vorher schon in einer Gruppe war, wird gefragt. */
export const sharesWeek = () => isSet(SHARE_WEEK, 'an')

/** Jede Teilnahme bekommt eine neue Kennung. */
export function join(name: string, group: string): Member {
  const member = { device: crypto.randomUUID(), name, group }
  localStorage.setItem(MEMBER, JSON.stringify(member))
  set(SHARE_WEEK, 'an')
  return member
}

const post = (action: string, body: unknown) => fetch(`${SERVICE}/${action}`, { method: 'POST', body: JSON.stringify(body) })

async function request(action: string, body: unknown) {
  const response = await post(action, body)
  if (!response.ok) throw new Error(`Rangliste: ${response.status}`)
  return response
}

export function queueResult(pairs: number, level: number) {
  if (!membership() || pairs < 1) return
  const result = { language: language.code, week: weekStart(toDay(new Date())), level, pairs }
  localStorage.setItem(WAITING, JSON.stringify(addResult(waiting(), result)))
}

async function send() {
  const member = membership()
  if (!member) return
  for (const result of waiting()) {
    const response = await post('melden', { ...member, ...result })

    // Abgelehnte Ergebnisse, zum Beispiel aus einer alten Woche, würden immer wieder abgelehnt.
    if (!response.ok && response.status !== 400) throw new Error(`Rangliste: ${response.status}`)
    const sent = JSON.stringify(result)
    localStorage.setItem(WAITING, JSON.stringify(waiting().filter((r) => JSON.stringify(r) !== sent)))
  }
}

let sending: Promise<void> = Promise.resolve()

/** Immer nur eine Meldung zur Zeit, sonst könnte eine noch nach dem Löschen ankommen. */
function enqueue(task: () => Promise<void>): Promise<void> {
  sending = sending.catch(() => {}).then(task)
  return sending
}

/** Meldet, was noch offen ist, auch was im selben Moment dazukommt. Schlägt es fehl, bleibt der Rest für das nächste Mal liegen. */
export const sendResults = () => enqueue(send)

/** Der Stand der Woche ergibt sich jedes Mal neu aus den Lernständen, deshalb muss nichts warten. */
export const sendWeek = () =>
  enqueue(async () => {
    const member = membership()
    const report = member && sharesWeek() && weekReport(apps.map((app) => storedProgress(app.storage)), toDay(new Date()))
    if (!report) return
    const state = JSON.stringify(report)
    if (localStorage.getItem(REPORTED) === state) return
    const response = await post('woche-melden', { ...member, ...report })

    // Abgelehnt wird zum Beispiel, wenn die Uhr falsch geht. Die Liste soll trotzdem erscheinen.
    if (!response.ok && response.status !== 400) throw new Error(`Rangliste: ${response.status}`)
    if (response.ok) localStorage.setItem(REPORTED, state)
  })

/** Beim Abschalten verschwinden auch die gemeldeten Werte. Klappt das nicht, bleibt der Schalter an. */
export async function shareWeek({ device }: Member, on: boolean) {
  if (!on) {
    await sending.catch(() => {})
    await request('woche-loeschen', { device })
    localStorage.removeItem(REPORTED)
  }
  set(SHARE_WEEK, on ? 'an' : 'aus')
}

const thisWeek = ({ device, group }: Member) => ({ device, group, week: weekStart(toDay(new Date())) })

export async function loadEntries(member: Member): Promise<Entry[]> {
  await sendResults()
  return entriesSchema.parse(await (await request('liste', thisWeek(member))).json())
}

export async function loadWeek(member: Member): Promise<WeekEntry[]> {
  await sendWeek()
  return weekEntriesSchema.parse(await (await request('woche', thisWeek(member))).json())
}

/** Alles, was der Dienst zu diesem Gerät gespeichert hat */
export async function ownEntries({ device }: Member): Promise<unknown> {
  return (await request('auskunft', { device })).json()
}

export async function rename(member: Member, name: string): Promise<Member> {
  await sending.catch(() => {})
  await request('umbenennen', { device: member.device, name })
  const renamed = { ...member, name }
  localStorage.setItem(MEMBER, JSON.stringify(renamed))
  return renamed
}

/** Löscht zuerst beim Dienst. Klappt das nicht, bleibt die Teilnahme bestehen, sonst wären die Einträge nicht mehr löschbar. */
export async function leave({ device }: Member) {
  await sending.catch(() => {})
  await request('loeschen', { device })
  for (const key of [MEMBER, WAITING, REPORTED]) localStorage.removeItem(key)
  set(SHARE_WEEK, 'aus')
}

export const createCode = () => crypto.getRandomValues(new Uint8Array(8))
