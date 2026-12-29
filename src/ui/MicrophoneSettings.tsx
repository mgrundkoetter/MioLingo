import { useState } from 'react'
import { canRecord, isMicKept, keepMic } from '../platform/recorder'
import { Switch } from './Switch'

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
      <Switch
        on={kept}
        onChange={(on) => {
          keepMic(on)
          setKept(on)
        }}
      >
        Mikrofon während der Sitzung anlassen
      </Switch>
      <p className="small">Klingt der Ton danach leiser, schalte es wieder aus.</p>
    </section>
  )
}
