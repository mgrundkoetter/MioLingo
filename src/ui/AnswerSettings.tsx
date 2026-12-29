import { useState } from 'react'
import { confirmAnswers, isAnswerConfirmed } from '../platform/answers'
import { Switch } from './Switch'

export function AnswerSettings() {
  const [confirmed, setConfirmed] = useState(isAnswerConfirmed)
  return (
    <section className="note">
      <h2>Auswahlfragen</h2>
      <p>Bei Fragen mit mehreren Antworten zählt der erste Tipp. Du kannst deine Antwort auch erst markieren und dann mit „Prüfen“ bestätigen.</p>
      <Switch
        on={confirmed}
        onChange={(on) => {
          confirmAnswers(on)
          setConfirmed(on)
        }}
      >
        Antworten erst bestätigen
      </Switch>
    </section>
  )
}
