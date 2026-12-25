import type { Rule } from '../content/schema'

/** Setzt *italienische Wörter* innerhalb deutscher Erklärungen ab. */
export const Mixed = ({ text }: { text: string }) =>
  text.split('*').map((part, i) =>
    i % 2 ? (
      <em key={i} lang="it">
        {part}
      </em>
    ) : (
      part
    ),
  )

export const RuleBody = ({ rule }: { rule: Rule }) => (
  <div className="rule">
    {rule.text.map((paragraph) => (
      <p key={paragraph}>
        <Mixed text={paragraph} />
      </p>
    ))}
    <dl className="examples">
      {rule.examples.map((example, i) => (
        <div key={i}>
          <dt className="italian" lang="it">
            {example.it}
          </dt>
          <dd>{example.de}</dd>
        </div>
      ))}
    </dl>
    {rule.note && (
      <p className="memo">
        <span className="strong">Merke:</span> <Mixed text={rule.note} />
      </p>
    )}
  </div>
)
