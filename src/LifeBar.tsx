import { dollars } from './format'
import type { Scored } from './types'

export interface LifeParts {
  money: number
  time: number
  wishes: number
}

/** Splits a life cost into what you pay, what the travel time is worth and what is missing. */
export function lifeParts(scored: Scored, hourValue: number): LifeParts {
  const time = Math.round(scored.hours * hourValue)
  return { money: scored.monthly, time, wishes: Math.max(0, scored.life_cost - scored.monthly - time) }
}

const LABELS: [keyof LifeParts, string][] = [
  ['money', 'Money'],
  ['time', 'Your time'],
  ['wishes', 'Missing wishes'],
]

export function LifeLegend({ parts }: { parts: LifeParts[] }) {
  return (
    <ul className="legend">
      {LABELS.filter(([key]) => parts.some((p) => p[key] > 0)).map(([key, label]) => (
        <li key={key}>
          <i className={`fill-${key}`} />
          {label}
        </li>
      ))}
    </ul>
  )
}

export function LifeBar({ parts, max }: { parts: LifeParts; max: number }) {
  const shown = LABELS.filter(([key]) => parts[key] > 0)
  const text = shown.map(([key, label]) => `${label} ${dollars(parts[key])}`).join(', ')
  return (
    <div className="life-bar" role="img" aria-label={`Per month: ${text}`} data-tip={text}>
      {shown.map(([key]) => (
        <span key={key} className={`fill-${key}`} style={{ width: `${(parts[key] / max) * 100}%` }} />
      ))}
    </div>
  )
}
