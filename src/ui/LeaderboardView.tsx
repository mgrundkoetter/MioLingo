import { useState, type FormEvent } from 'react'
import { units } from '../content'
import { levelOf, MAX_NAME, nameSchema, newGroup, readGroup, showGroup, type Member } from '../core/leaderboard'
import type { Progress } from '../core/progress'
import { sprintWords } from '../core/sprint'
import { contact, createCode, join, leave, membership } from '../platform/leaderboard'
import { BackLink } from './controls'
import { Ranking } from './Ranking'

export function LeaderboardView({ progress }: { progress: Progress }) {
  const [member, setMember] = useState(membership)
  return (
    <main className="page">
      <header className="hero">
        <BackLink />
        <h1>Rangliste im Paare-Sprint</h1>
      </header>
      {member ? <Group member={member} level={levelOf(sprintWords(units, progress).length)} onLeave={() => setMember(undefined)} /> : <Join onJoin={setMember} />}
      <Privacy />
    </main>
  )
}

function Join({ onJoin }: { onJoin: (member: Member) => void }) {
  const [name, setName] = useState('')
  const [code, setCode] = useState('')
  const [error, setError] = useState('')

  const submit = (event: FormEvent) => {
    event.preventDefault()
    const valid = nameSchema.safeParse(name)
    const group = code.trim() ? readGroup(code) : newGroup(createCode())
    if (!valid.success) return setError('Der Spitzname darf nur Buchstaben, Ziffern, Leerzeichen und einfache Satzzeichen enthalten.')
    if (!group) return setError('Der Code stimmt nicht. Er hat acht Zeichen, zum Beispiel ABCD-2345.')
    onJoin(join(valid.data, group))
  }

  return (
    <section className="note">
      <h2>Mit Freunden vergleichen</h2>
      <p>In einer Gruppe seht ihr, wer diese Woche die meisten Paare gefunden hat. Jeden Montag beginnt die Liste neu.</p>
      <p>Ohne Code gründest du eine neue Gruppe und kannst danach Freunde einladen.</p>
      <form className="column" lang="de" onSubmit={submit}>
        <label>
          Spitzname
          <input type="text" value={name} maxLength={MAX_NAME} autoComplete="off" required onChange={(e) => setName(e.target.value)} />
        </label>
        <label>
          Code der Gruppe
          <input type="text" value={code} placeholder="ABCD-2345" autoComplete="off" autoCapitalize="characters" spellCheck={false} onChange={(e) => setCode(e.target.value)} />
        </label>
        {error && <p role="alert">{error}</p>}
        <p className="small">Nimm nicht deinen vollen Namen. Alle in der Gruppe sehen Spitzname und Ergebnis. Bist du unter 16, frag vorher deine Eltern. Mit dem Mitmachen stimmst du zu, dass beides wie unten beschrieben gespeichert wird.</p>
        <button className="btn primary">{code.trim() ? 'Gruppe beitreten' : 'Gruppe gründen'}</button>
      </form>
    </section>
  )
}

function Group({ member, level, onLeave }: { member: Member; level: number; onLeave: () => void }) {
  const [message, setMessage] = useState('')
  const code = showGroup(member.group)

  const invite = async () => {
    const text = `Spiel mit mir den Paare-Sprint in MioLingo! Öffne dort die Rangliste und gib den Code ${code} ein.`
    if (navigator.share) return navigator.share({ text, url: `${location.origin}${import.meta.env.BASE_URL}` }).catch(() => {})
    await navigator.clipboard.writeText(text).then(
      () => setMessage('Die Einladung ist kopiert.'),
      () => setMessage(`Gib diesen Code weiter: ${code}`),
    )
  }

  const quit = () =>
    leave(member).then(onLeave, () => setMessage('Deine Einträge ließen sich nicht löschen. Prüfe deine Verbindung und versuch es noch einmal.'))

  return (
    <>
      <section>
        <h2>Diese Woche</h2>
        <Ranking member={member} level={level} />
        <p className="small">Verglichen wird, wer ähnlich viele Wörter kennt. Mit wenigen Wörtern wiederholen sich die Paare öfter, das macht schneller.</p>
      </section>
      <section className="note">
        <h2>Deine Gruppe</h2>
        <p>
          Code: <span className="strong">{code}</span>
        </p>
        <button className="btn" onClick={() => void invite()}>
          Freunde einladen
        </button>
        <button className="btn" onClick={() => void quit()}>
          Verlassen und meine Einträge löschen
        </button>
        <p role="status">{message}</p>
      </section>
    </>
  )
}

const Privacy = () => (
  <details>
    <summary>Datenschutz</summary>
    <div className="column" lang="de">
      <p>Verantwortlich ist {contact}. Die Teilnahme ist freiwillig, Grundlage ist deine Einwilligung (Art. 6 Abs. 1 lit. a DSGVO).</p>
      <p>Gespeichert werden Spitzname, Code der Gruppe, Sprache, Woche, Wortschatzklasse, dein bestes Ergebnis und die Prüfsumme einer zufälligen Kennung. Wer den Code kennt, sieht Spitznamen und Ergebnisse. Dein übriger Lernstand bleibt auf dem Gerät.</p>
      <p>Die Daten liegen bei Cloudflare in einer Datenbank in der EU. Cloudflare verarbeitet beim Aufruf auch deine IP-Adresse, dabei kann sie in die USA gelangen. Der Dienst selbst speichert sie nicht.</p>
      <p>Einträge verschwinden spätestens gut zwei Wochen nach dem Ende ihrer Woche. Mit „Verlassen und meine Einträge löschen“ widerrufst du deine Einwilligung, und alles wird sofort gelöscht. In den automatischen Sicherungen von Cloudflare bleibt es noch bis zu sieben Tage. Tu das, bevor du die App löschst, denn die Kennung liegt nur auf deinem Gerät.</p>
      <p>Du hast das Recht auf Auskunft, Berichtigung, Löschung, Einschränkung und Übertragung deiner Daten und kannst dich bei einer Datenschutzbehörde beschweren.</p>
    </div>
  </details>
)
