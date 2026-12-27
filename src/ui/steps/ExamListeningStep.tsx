import { useRef, useState } from 'react'
import type { Exam } from '../../content'
import { examResultId } from '../../core/session'
import { Listen, QuestionPreview } from './Listen'
import { QuestionList } from './Question'

type Props = { exam: Exam; onDone: (results: Record<string, boolean>) => void }

/** Ein unbekannter Text mit vier Fragen. */
export function ExamListeningStep({ exam, onDone }: Props) {
  const { title, setting, figure, lines, questions } = exam.listening
  const [asking, setAsking] = useState(false)
  const results = useRef<Record<string, boolean>>({})

  if (asking) {
    return (
      <QuestionList
        questions={questions}
        onAnswer={(index, right) => (results.current[examResultId(exam, 'listening', index)] = right)}
        onDone={() => onDone(results.current)}
      />
    )
  }
  return (
    <Listen title={title} text={`${setting} Hör so oft zu, wie du möchtest. Achte auf diese Fragen:`} figure={figure} lines={lines} next="Zu den Fragen" onNext={() => setAsking(true)}>
      <QuestionPreview questions={questions} />
    </Listen>
  )
}
