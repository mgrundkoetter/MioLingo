import { useState, type FormEvent } from 'react'
import { units } from '../content'
import { levelOf, MAX_NAME, nameSchema, newGroup, readGroup, showGroup, type Member } from '../core/leaderboard'
import type { Progress } from '../core/progress'
import { sprintWords } from '../core/sprint'
import { contact, createCode, join, leave, membership, ownEntries, rename, sharesWeek, shareWeek } from '../platform/leaderboard'
import { saveJson } from '../platform/storage'
import { BackLink, focusOnMount } from './controls'
import { Icon } from './Icon'
import { SprintRanking, WordRanking } from './Ranking'
import { Switch } from './Switch'

const NAME_RULE = 'Der Spitzname darf nur Buchstaben, Ziffern, Leerzeichen und einfache Satzzeichen enthalten.'

export function LeaderboardView({ progress }: { progress: Progress }) {
  const [member, setMember] = useState(membership)
  return (
    <main className="page">
      <header className="hero">
        <BackLink />
        <h1>Rangliste</h1>
      </header>
      {member ? <Group member={member} level={levelOf(sprintWords(units, progress).length)} onChange={setMember} /> : <Join onJoin={setMember} />}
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
    if (!valid.success) return setError(NAME_RULE)
    if (!group) return setError('Der Code stimmt nicht. Er hat acht Zeichen, zum Beispiel ABCD-2345.')
    onJoin(join(valid.data, group))
  }

  return (
    <section className="note">
      <h2>Mit Freunden vergleichen</h2>
      <p>In einer Gruppe seht ihr, wer diese Woche die meisten Wörter gefestigt und im Paare-Sprint die meisten Paare gefunden hat, egal in welcher Sprache. Ihr habt auch ein gemeinsames Ziel. Jeden Montag beginnt alles neu.</p>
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
        <p className="small">Nimm nicht deinen vollen Namen. Alle in der Gruppe sehen Spitzname, Ergebnisse im Sprint, Lerntage, gefestigte Wörter und Tage in Folge. Bist du unter 16, frag vorher deine Eltern. Mit dem Mitmachen stimmst du zu, dass das wie unten beschrieben gespeichert wird. Lerntage, Wörter und Tage in Folge kannst du danach wieder abschalten.</p>
        <button className="btn primary">{code.trim() ? 'Gruppe beitreten' : 'Gruppe gründen'}</button>
      </form>
    </section>
  )
}

/** Der Stift öffnet das Feld, Haken und Kreuz schließen es wieder. */
function Nickname({ member, onChange, onMessage }: { member: Member; onChange: (member: Member) => void; onMessage: (message: string) => void }) {
  const [draft, setDraft] = useState<string>()
  const [saving, setSaving] = useState(false)

  const submit = async (event: FormEvent) => {
    event.preventDefault()
    const valid = nameSchema.safeParse(draft)
    if (!valid.success) return onMessage(NAME_RULE)
    if (valid.data === member.name) return setDraft(undefined)
    setSaving(true)
    try {
      onChange(await rename(member, valid.data))
      onMessage('Dein Spitzname ist geändert.')
      setDraft(undefined)
    } catch {
      onMessage('Der Spitzname ließ sich nicht ändern. Prüfe deine Verbindung und versuch es noch einmal.')
    }
    setSaving(false)
  }

  if (draft === undefined) {
    return (
      <p className="nickname">
        Spitzname: <span className="strong">{member.name}</span>
        <button
          className="icon"
          aria-label="Spitznamen ändern"
          onClick={() => {
            onMessage('')
            setDraft(member.name)
          }}
        >
          <Icon name="pencil" />
        </button>
      </p>
    )
  }
  return (
    <form className="nickname" lang="de" onSubmit={(event) => void submit(event)}>
      <input
        ref={focusOnMount}
        type="text"
        aria-label="Spitzname"
        value={draft}
        maxLength={MAX_NAME}
        autoComplete="off"
        required
        onChange={(e) => setDraft(e.target.value)}
        onKeyDown={(e) => e.key === 'Escape' && setDraft(undefined)}
      />
      <button className="icon" aria-label="Spitznamen übernehmen" disabled={saving}>
        <Icon name="check" />
      </button>
      <button
        type="button"
        className="icon"
        aria-label="Abbrechen"
        disabled={saving}
        onClick={() => {
          onMessage('')
          setDraft(undefined)
        }}
      >
        <Icon name="cross" />
      </button>
    </form>
  )
}

function Group({ member, level, onChange }: { member: Member; level: number; onChange: (member?: Member) => void }) {
  const [message, setMessage] = useState('')
  const [list, setList] = useState<'words' | 'sprint'>('words')
  const [sharing, setSharing] = useState(sharesWeek)
  const [switching, setSwitching] = useState(false)
  const code = showGroup(member.group)

  const invite = async () => {
    const text = `Lern mit mir in MioLingo! Öffne dort die Rangliste und gib den Code ${code} ein.`
    if (navigator.share) return navigator.share({ text, url: `${location.origin}${import.meta.env.BASE_URL}` }).catch(() => {})
    await navigator.clipboard.writeText(text).then(
      () => setMessage('Die Einladung ist kopiert.'),
      () => setMessage(`Gib diesen Code weiter: ${code}`),
    )
  }

  const save = () =>
    ownEntries(member)
      .then((entries) => saveJson({ name: member.name, group: member.group, entries }, 'rangliste-meine-daten.json'))
      .catch(() => setMessage('Deine Daten ließen sich nicht sichern. Prüfe deine Verbindung und versuch es noch einmal.'))

  const share = async (on: boolean) => {
    setMessage('')
    setSwitching(true)
    await shareWeek(member, on).then(
      () => setSharing(on),
      () => setMessage('Deine Lerntage und Wörter ließen sich nicht löschen. Prüfe deine Verbindung und versuch es noch einmal.'),
    )
    setSwitching(false)
  }

  const quit = () =>
    leave(member).then(() => onChange(), () => setMessage('Deine Einträge ließen sich nicht löschen. Prüfe deine Verbindung und versuch es noch einmal.'))

  return (
    <>
      <section>
        <h2>Diese Woche</h2>
        <div className="split">
          <button className="choice" aria-pressed={list === 'words'} onClick={() => setList('words')}>
            Wörter
          </button>
          <button className="choice" aria-pressed={list === 'sprint'} onClick={() => setList('sprint')}>
            Paare-Sprint
          </button>
        </div>
        {list === 'words' ? (
          <>
            {!sharing && (
              <div className="note">
                <p>Hier zählen Wörter, Lerntage und Tage in Folge. Deine sieht die Gruppe erst, wenn du unten bei „Deine Gruppe“ zustimmst.</p>
              </div>
            )}
            <WordRanking key={String(sharing)} member={member} />
            <p className="small">
              Ein Wort zählt in der Woche, in der es sicher sitzt. Das dauert ab dem ersten Üben mindestens elf Tage. Bei gleich vielen Wörtern zählen die Lerntage. Der Stern zeigt die Tage in Folge, alle Sprachen zusammen.
            </p>
          </>
        ) : (
          <>
            <SprintRanking key={String(sharing)} member={member} level={level} />
            <p className="small">Verglichen wird, wer ähnlich viele Wörter kennt. Mit wenigen Wörtern wiederholen sich die Paare öfter, das macht schneller.</p>
          </>
        )}
      </section>
      <section className="note">
        <h2>Deine Gruppe</h2>
        <p>
          Code: <span className="strong">{code}</span>
        </p>
        <Nickname member={member} onChange={onChange} onMessage={setMessage} />
        <Switch on={sharing} disabled={switching} onChange={(on) => void share(on)}>
          Lerntage, gefestigte Wörter und Tage in Folge teilen
        </Switch>
        <p className="small">Mit dem Einschalten stimmst du zu, dass sie wie unten beschrieben gespeichert werden. Beim Ausschalten werden sie gelöscht.</p>
        <button className="btn primary" onClick={() => void invite()}>
          Freunde einladen
        </button>
        <button className="link" onClick={() => void save()}>
          <Icon name="download" />
          Meine Daten sichern
        </button>
        <button className="btn danger" onClick={() => void quit()}>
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
      <p>Gespeichert werden Spitzname, Code der Gruppe, Woche und die Prüfsumme einer zufälligen Kennung. Dazu kommen aus dem Paare-Sprint Sprache, Wortschatzklasse und dein bestes Ergebnis.</p>
      <p>Wenn du sie teilst, werden auch die Wochentage gespeichert, an denen du geübt hast, die Zahl der gefestigten Wörter und die Tage in Folge. Der Schalter bei „Deine Gruppe“ widerruft nur diesen Teil und löscht ihn.</p>
      <p>Wer den Code kennt, sieht alles außer der Prüfsumme. Dein übriger Lernstand bleibt auf dem Gerät.</p>
      <p>Die Daten liegen bei Cloudflare in einer Datenbank in der EU. Cloudflare verarbeitet beim Aufruf auch deine IP-Adresse, dabei kann sie in die USA gelangen. Der Dienst selbst speichert sie nicht.</p>
      <p>Einträge verschwinden spätestens gut zwei Wochen nach dem Ende ihrer Woche. Mit „Verlassen und meine Einträge löschen“ widerrufst du deine Einwilligung, und alles wird sofort gelöscht. In den automatischen Sicherungen von Cloudflare bleibt es noch bis zu sieben Tage. Tu das, bevor du die App löschst, denn die Kennung liegt nur auf deinem Gerät.</p>
      <p>Du hast das Recht auf Auskunft, Berichtigung, Löschung, Einschränkung und Übertragung deiner Daten. Am schnellsten geht das hier in der App: „Meine Daten sichern“ gibt dir alles, was gespeichert ist, als Datei. Deinen Spitznamen kannst du ändern und alle Einträge löschen.</p>
      <p>Per E-Mail lässt sich ein Eintrag meist nicht zuordnen, denn der Dienst kennt weder deinen Namen noch deine Adresse. Du kannst dich außerdem bei einer Datenschutzbehörde beschweren.</p>
    </div>
  </details>
)
