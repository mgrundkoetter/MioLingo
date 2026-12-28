import { useState } from 'react'
import { confirmAnswers, isAnswerConfirmed } from '../platform/answers'

export function AnswerSettings() {
  const [confirmed, setConfirmed] = useState(isAnswerConfirmed)
  return (
    <section className="note">
      <h2>Auswahlfragen</h2>
      <p>Bei Fragen mit mehreren Antworten zählt der erste Tipp. Du kannst deine Antwort auch erst markieren und dann mit „Prüfen“ bestätigen.</p>
      <label className="check">
        <input
          type="checkbox"
          checked={confirmed}
          onChange={(e) => {
            confirmAnswers(e.target.checked)
            setConfirmed(e.target.checked)
          }}
        />
        Antworten erst bestätigen
      </label>
    </section>
  )
}
