import type { ReactNode } from 'react'

type Props = { on: boolean; disabled?: boolean; onChange: (on: boolean) => void; children: ReactNode }

/** Schalter wie in den Einstellungen von iOS. */
export const Switch = ({ on, disabled, onChange, children }: Props) => (
  <label className="switch">
    <span>{children}</span>
    <input type="checkbox" role="switch" aria-checked={on} checked={on} disabled={disabled} onChange={(e) => onChange(e.target.checked)} />
  </label>
)
