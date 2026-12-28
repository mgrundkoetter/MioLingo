import type { Line } from '../../content'
import { stopAudio } from '../../platform/audio'
import { focusOnMount, ReadableLines } from '../controls'

/** Schluss jeder Szene zum Hören oder Lesen: der ganze Text mit Übersetzung. */
export const Transcript = ({ lines, onDone }: { lines: Line[]; onDone: () => void }) => (
  <div className="sides">
    <div>
      <div>
        <h1 ref={focusOnMount} tabIndex={-1}>
          Zum Nachlesen
        </h1>
        <p>Tippe einen Satz an, um ihn zu hören.</p>
      </div>
    </div>
    <div>
      <ReadableLines lines={lines} />
      <button
        className="btn primary bottom"
        onClick={() => {
          stopAudio()
          onDone()
        }}
      >
        Fertig
      </button>
    </div>
  </div>
)
