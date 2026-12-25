import type { Rule } from '../../content/schema'
import { RuleBody } from '../RuleBody'

export const ExplainStep = ({ rule, onDone }: { rule: Rule; onDone: () => void }) => (
  <>
    <h1 className="rule-title">{rule.title}</h1>
    <RuleBody rule={rule} />
    <button className="btn primary bottom" onClick={onDone}>
      Verstanden
    </button>
  </>
)
