import type { Discovery } from '../../content'
import { Lines } from '../controls'
import { Question } from './Question'

/** Erst selbst ein Muster suchen, dann folgt die Regel. Zählt nicht und lässt sich überspringen. */
export const DiscoverStep = ({ discovery: { items, question }, onDone }: { discovery: Discovery; onDone: () => void }) => (
  <>
    <Question question={question} praise="Gut erkannt." next="Zur Regel" onNext={onDone}>
      <Lines lines={items.map(({ id, text, de }) => ({ audioId: id, text, de }))} autoPlay />
    </Question>
    <button className="link skip" onClick={onDone}>
      Gleich zur Regel
    </button>
  </>
)
