import { useEffect, useRef, useState } from 'react'
import { hint, rate, type Rating, type SpokenWord } from '../core/pronunciation'
import { isPronunciationOn, scorePronunciation } from '../platform/pronunciation'
import { language } from '../language'

export type Assessment = { state: 'none' | 'busy' | 'failed' } | { state: 'done'; words: SpokenWord[] }

/**
 * Bewertet Aufnahmen, wenn das in den Einstellungen eingeschaltet ist. Es zählt nur die neueste.
 * `tolerance` hebt die Werte an, wo das Modell strenger urteilt als bei ganzen Sätzen.
 */
export function useAssessment(text: string, tolerance: number) {
  const [assessment, setAssessment] = useState<Assessment>({ state: 'none' })
  const latest = useRef(0)
  useEffect(() => () => void latest.current++, [])

  const assess = async (url: string) => {
    if (!isPronunciationOn()) return
    const own = ++latest.current
    setAssessment({ state: 'busy' })
    const result = await scorePronunciation(url, text).then(
      (words): Assessment => ({ state: 'done', words: words.map((w) => ({ ...w, score: w.score + tolerance })) }),
      (): Assessment => ({ state: 'failed' }),
    )
    if (own === latest.current) setAssessment(result)
  }
  const reset = () => {
    latest.current++
    setAssessment({ state: 'none' })
  }
  return { assessment, assess, reset }
}

const RATINGS: Record<Rating, string> = { clear: '', unclear: ' (undeutlich)', missed: ' (nicht erkannt)' }

/** Der Text, nach einer Bewertung Wort für Wort eingefärbt. */
export const RatedPhrase = ({ text, assessment }: { text: string; assessment: Assessment }) => (
  <p className="phrase foreign" lang={language.code}>
    {assessment.state === 'done' && assessment.words.length
      ? assessment.words.map(({ word, score }, i) => (
          <span key={i}>
            <span className={rate(score)}>{word}</span>
            <span className="visually-hidden" lang="de">
              {RATINGS[rate(score)]}
            </span>{' '}
          </span>
        ))
      : text}
  </p>
)

/** Steht auch leer da, damit das Mikrofon nicht verrutscht. */
export function AssessmentStatus({ assessment }: { assessment: Assessment }) {
  if (!isPronunciationOn()) return null
  return (
    <p className="assessment" role="status">
      {assessment.state === 'busy' && (
        <>
          <span className="listening" aria-hidden="true">
            <span />
            <span />
            <span />
            <span />
          </span>
          Ich höre mir deine Aufnahme an
        </>
      )}
      {assessment.state === 'failed' && 'Die Bewertung hat diesmal nicht geklappt.'}
      {assessment.state === 'done' && hint(assessment.words)}
    </p>
  )
}
