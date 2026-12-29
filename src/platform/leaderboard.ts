import { toDay } from '../core/dates'
import { addResult, entriesSchema, weekStart, type Entry, type Member, type Result } from '../core/leaderboard'
import { language } from '../language'

const SERVICE = import.meta.env.VITE_RANGLISTE

/** Verantwortlich für die gespeicherten Daten */
export const contact = import.meta.env.VITE_RANGLISTE_KONTAKT

export const hasLeaderboard = !!SERVICE && !!contact

// Name und Gruppe gelten für alle Sprachen im selben Speicher.
const MEMBER = 'lingo.rangliste'
const WAITING = 'lingo.rangliste.offen'

const read = <T>(key: string): T | undefined => JSON.parse(localStorage.getItem(key) ?? 'null') ?? undefined

export const membership = () => (hasLeaderboard ? read<Member>(MEMBER) : undefined)

const waiting = () => read<Result[]>(WAITING) ?? []

/** Jede Teilnahme bekommt eine neue Kennung. */
export function join(name: string, group: string): Member {
  const member = { device: crypto.randomUUID(), name, group }
  localStorage.setItem(MEMBER, JSON.stringify(member))
  return member
}

const post = (action: string, body: unknown) => fetch(`${SERVICE}/${action}`, { method: 'POST', body: JSON.stringify(body) })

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

/** Meldet, was noch offen ist, auch was im selben Moment dazukommt. Schlägt es fehl, bleibt der Rest für das nächste Mal liegen. */
export function sendResults(): Promise<void> {
  sending = sending.catch(() => {}).then(send)
  return sending
}

export async function loadEntries({ device, group }: Member): Promise<Entry[]> {
  await sendResults()
  const response = await post('liste', { device, group, language: language.code, week: weekStart(toDay(new Date())) })
  if (!response.ok) throw new Error(`Rangliste: ${response.status}`)
  return entriesSchema.parse(await response.json())
}

/** Alles, was der Dienst zu diesem Gerät gespeichert hat */
export async function ownEntries({ device }: Member): Promise<unknown> {
  const response = await post('auskunft', { device })
  if (!response.ok) throw new Error(`Rangliste: ${response.status}`)
  return response.json()
}

export async function rename(member: Member, name: string): Promise<Member> {
  await sending.catch(() => {})
  const response = await post('umbenennen', { device: member.device, name })
  if (!response.ok) throw new Error(`Rangliste: ${response.status}`)
  const renamed = { ...member, name }
  localStorage.setItem(MEMBER, JSON.stringify(renamed))
  return renamed
}

/** Löscht zuerst beim Dienst. Klappt das nicht, bleibt die Teilnahme bestehen, sonst wären die Einträge nicht mehr löschbar. */
export async function leave({ device }: Member) {
  await sending.catch(() => {})
  const response = await post('loeschen', { device })
  if (!response.ok) throw new Error(`Rangliste: ${response.status}`)
  localStorage.removeItem(MEMBER)
  localStorage.removeItem(WAITING)
}

export const createCode = () => crypto.getRandomValues(new Uint8Array(8))
