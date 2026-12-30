import { useEffect, useState } from 'react'

const megabytes = new Intl.NumberFormat('de', { style: 'unit', unit: 'megabyte', maximumFractionDigits: 1 })

/** Belegter Speicher, einmal beim Einblenden gemessen. */
export function StoredSize({ measure }: { measure: () => Promise<number> }) {
  const [measured] = useState(measure)
  const [bytes, setBytes] = useState(0)
  useEffect(() => void measured.then(setBytes).catch(() => {}), [measured])
  return bytes > 0 && <span className="small">{megabytes.format(bytes / 1e6)}</span>
}
