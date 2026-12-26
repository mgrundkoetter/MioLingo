import { useState } from 'react'
import { playComparison } from '../platform/audio'
import { useAssessment } from './Assessment'
import { useRecorder } from './hooks'

type Options = { text: string; audioId: string; rated: boolean; open: boolean }

/** Einen Text sprechen: aufnehmen, danach auflösen, vergleichen und auf Wunsch bewerten. */
export function useSpeaking({ text, audioId, rated, open }: Options) {
  const [revealed, setRevealed] = useState(open)
  const { assessment, assess, reset } = useAssessment(text)
  const recorder = useRecorder((url) => {
    setRevealed(true)
    if (rated) void assess(url)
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
