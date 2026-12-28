import { useState } from 'react'
import { playComparison } from '../platform/audio'
import { useAssessment } from './Assessment'
import { useRecorder } from './hooks'

type Options = { text: string; audioId: string; open: boolean; tolerance?: number }

/** Einen Text sprechen: aufnehmen, danach auflösen, vergleichen und auf Wunsch bewerten. */
export function useSpeaking({ text, audioId, open, tolerance = 0 }: Options) {
  const [revealed, setRevealed] = useState(open)
  const { assessment, assess, reset } = useAssessment(text, tolerance)
  const recorder = useRecorder((url) => {
    setRevealed(true)
    void assess(url)
    void playComparison(audioId, url)
  })
  const toggle = () => {
    reset()
    return recorder.toggle()
  }
  return {
    recorder: { ...recorder, toggle },
    recording: recorder.state !== 'idle',
    revealed,
    reveal: () => setRevealed(true),
    assessment,
    compare: () => void (recorder.url && playComparison(audioId, recorder.url)),
  }
}
