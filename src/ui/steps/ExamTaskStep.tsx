import { useState } from 'react'
import type { Exam } from '../../content'
import { examResultId } from '../../core/session'
import { playRecording } from '../../platform/audio'
import { focusOnMount, Lines, Recorder } from '../controls'
import { useRecorder, useTapGuard } from '../hooks'
import { Mixed } from '../RuleBody'
import { language } from '../../language'

type Props = { exam: Exam; skill: 'writing' | 'speaking'; onDone: (results: Record<string, boolean>) => void }

/** Frei schreiben oder sprechen, danach mit einem Beispiel vergleichen und abhaken. */
export function ExamTaskStep({ exam, skill, onDone }: Props) {
  const { task, points, lines } = exam[skill]
  const [text, setText] = useState('')
  const [checking, setChecking] = useState(false)
  const [reached, setReached] = useState(() => points.map(() => false))
  const recorder = useRecorder((url) => void playRecording(url))
  const recording = recorder.state !== 'idle'
  const guarded = useTapGuard(checking)
  const writing = skill === 'writing'

  return (
    <div className="sides">
      <div>
        <div>
          <h1 ref={focusOnMount} tabIndex={-1}>
            {writing ? 'Schreib selbst' : 'Sprich frei'}
          </h1>
          <p>{task}</p>
        </div>
      </div>
      <div>
        {writing ? (
          <textarea
            lang={language.code}
            rows={6}
            aria-label="Dein Text"
            placeholder={`Auf ${language.language}`}
            autoComplete="off"
            autoCorrect="off"
            spellCheck={false}
            readOnly={checking}
            value={text}
            onChange={(e) => setText(e.target.value)}
          />
        ) : (
          <Recorder recorder={recorder} />
        )}

        {checking && (
          <>
            <section>
              <h2>So könnte es klingen</h2>
              <Lines lines={lines} disabled={recording} />
            </section>
            <section>
              <h2>Was hast du geschafft?</h2>
              {points.map((point, i) => (
                <label key={point} className="check">
                  <input type="checkbox" checked={reached[i]} onChange={() => setReached(reached.map((r, k) => (k === i ? !r : r)))} />
                  <span>
                    <Mixed text={point} />
                  </span>
                </label>
              ))}
            </section>
          </>
        )}

        {checking ? (
          <button className="btn primary bottom" disabled={recording || guarded} onClick={() => onDone(Object.fromEntries(reached.map((r, i) => [examResultId(exam, skill, i), r])))}>
            Weiter
          </button>
        ) : (
          <button className="btn primary bottom" disabled={recording || (writing && !text.trim())} onClick={() => setChecking(true)}>
            Vergleichen
          </button>
        )}
      </div>
    </div>
  )
}
