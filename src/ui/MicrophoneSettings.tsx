import { useState } from 'react'
import { canRecord, isMicKept, keepMic } from '../platform/recorder'

export function MicrophoneSettings() {
  const [kept, setKept] = useState(isMicKept)
  if (!canRecord()) return null
  return (
    <section className="note">
      <h2>Mikrofon</h2>
      <p>
        iOS fragt bei abgelegten Web-Apps immer wieder nach dem Mikrofon. Bleibt es während einer Sitzung an, kommt die Frage nur bei
        der ersten Aufnahme. Der orange Punkt leuchtet dann bis zum Ende der Sitzung, gespeichert wird weiterhin nur, was du aufnimmst.
      </p>
      <label className="check">
        <input
          type="checkbox"
          checked={kept}
          onChange={(e) => {
            keepMic(e.target.checked)
            setKept(e.target.checked)
          }}
        />
        Mikrofon während der Sitzung anlassen
      </label>
      <p className="small">Klingt der Ton danach leiser, schalte es wieder aus.</p>
    </section>
  )
}
