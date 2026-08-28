import type { Home } from './types'

const WALLS = ['#C9D6D2', '#D9CDB8', '#B7C7D6', '#CDBFD1', '#C6D2B4', '#D8BDB0']
const ROOFS = ['#34495A', '#5A4650', '#3E5B53', '#54525F']
const SKIES = ['#24495C', '#2D4263', '#35506A', '#3B4767']

/** A small drawing of a home at dusk. The listings are made up, so a photo would be too. */
export function HomeArt({ home }: { home: Pick<Home, 'id' | 'kind' | 'beds' | 'features'> }) {
  const seed = Number(home.id.replace(/\D/g, '')) || 1
  const pick = (list: string[], salt: number) => list[(seed * salt) % list.length]!
  const wall = pick(WALLS, 7)
  const roof = pick(ROOFS, 5)
  const lit = (i: number) => ((seed >> (i % 6)) & 1 ? '#F7D27A' : '#5B7383')
  const flat = home.kind === 'condo' || home.kind === 'apartment'
  const tall = home.kind === 'townhouse'
  const width = flat ? 92 : tall ? 60 : 84 + Math.min(home.beds, 5) * 5
  const left = 100 - width / 2
  const top = flat ? 26 : tall ? 40 : 58
  const columns = flat ? 4 : tall ? 2 : 3
  const rows = flat ? 4 : tall ? 2 : 1
  const gap = width / columns
  const door = left + gap * (columns - 1) + gap / 2
  return (
    <svg className="art" viewBox="0 0 200 120" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <rect width="200" height="120" fill={pick(SKIES, 3)} />
      <circle cx={30 + (seed % 5) * 32} cy="20" r="7" fill="#E9EEF0" opacity=".75" />
      <path d={`M0 ${92 - (seed % 9)}Q50 ${76 + (seed % 11)} 100 90T200 ${84 + (seed % 7)}V120H0Z`} fill="#1D3A3F" />
      <rect y="103" width="200" height="17" fill="#17302F" />
      <rect x={left} y={top} width={width} height={104 - top} fill={wall} />
      {flat ? (
        <rect x={left - 3} y={top - 5} width={width + 6} height="6" fill={roof} />
      ) : (
        <path d={`M${left - 7} ${top + 1}L100 ${top - (tall ? 20 : 27)}L${left + width + 7} ${top + 1}Z`} fill={roof} />
      )}
      {Array.from({ length: rows * columns }, (_, i) => {
        const row = Math.floor(i / columns)
        const column = i % columns
        if (row === rows - 1 && column === columns - 1) return null
        const height = flat ? 11 : 15
        return (
          <rect
            key={i}
            x={left + gap * column + gap / 2 - 6}
            y={top + 8 + row * (flat ? 18 : 26)}
            width="12"
            height={height}
            fill={lit(i)}
          />
        )
      })}
      <circle cx={door} cy="82" r="17" fill="#F2B632" opacity=".28" />
      <rect x={door - 6} y="84" width="12" height="20" fill={roof} />
      <circle cx={door} cy="79" r="2.6" fill="#FFD873" />
      {home.features.includes('pool') && <ellipse cx={left - 14} cy="110" rx="16" ry="4" fill="#5DB7D6" />}
      {home.features.includes('yard') && <circle cx={left + width + 17} cy="92" r="12" fill="#2F5B4C" />}
    </svg>
  )
}
