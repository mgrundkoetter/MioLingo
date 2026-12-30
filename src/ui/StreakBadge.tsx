import { nextStreakTier, STREAK_TIERS, streakTierOf } from '../core/streak'

export const daysInRow = (days: number) => (days === 1 ? '1 Tag in Folge' : `${days} Tage in Folge`)

export function toNextStreakTier(days: number) {
  const next = nextStreakTier(days)
  if (!next) return 'Höher geht es nicht.'
  const missing = next.days - days
  return `Noch ${missing === 1 ? 'ein Tag' : `${missing} Tage`} bis ${next.name}.`
}

/**
 * Stern aus gedrehten Quadraten mit der Zahl der Tage. Alle zwei Stufen kommt ein Quadrat dazu,
 * dazwischen Punkte an den Spitzen. So ist die Stufe auch ohne Farbe zu erkennen.
 */
export function StreakBadge({ days }: { days: number }) {
  const tier = streakTierOf(days)
  const step = tier ? STREAK_TIERS.indexOf(tier) : 0
  const squares = Math.floor(step / 2) + 1
  const turns = Array.from({ length: squares }, (_, i) => (i * 90) / squares)
  const digits = String(days).length

  return (
    <svg viewBox="0 0 100 100" role="img" aria-label={`${daysInRow(days)}${tier ? `, ${tier.name}` : ''}`} className={`streak ${tier?.id ?? 'raw'}`}>
      {turns.map((turn) => (
        <rect key={turn} x="18" y="18" width="64" height="64" rx="5" transform={`rotate(${turn} 50 50)`} className="body" />
      ))}
      {step % 2 === 1 &&
        turns.flatMap((turn) => [45, 135, 225, 315].map((corner) => <circle key={turn + corner} cx="88.5" cy="50" r="3.6" transform={`rotate(${turn + corner} 50 50)`} className="tip" />))}
      <circle cx="50" cy="50" r="30" className="ring" />
      <circle cx="50" cy="50" r="26" className="plate" />
      <text x="50" y="50" dy=".36em" textAnchor="middle" fontSize={[34, 34, 32, 25, 20][digits]}>
        {days}
      </text>
    </svg>
  )
}
