type Props = { question: string; action: string; onConfirm: () => void; onCancel: () => void }

const showUp = (element: HTMLElement | null) => element?.scrollIntoView({ block: 'center' })

/** Rückfrage vor einem Schritt, der etwas löscht oder ersetzt. */
export const Confirm = ({ question, action, onConfirm, onCancel }: Props) => (
  <section className="note confirm" ref={showUp}>
    <p className="strong">{question}</p>
    <button className="btn primary" onClick={onConfirm}>
      {action}
    </button>
    <button className="btn" onClick={onCancel}>
      Abbrechen
    </button>
  </section>
)
