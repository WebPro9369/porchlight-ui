import { useState } from 'react'
import { capital, dollars, shortDollars } from '../format'
import { useShared } from '../shared'
import type { HorizonBlock } from '../types'
import { Notes } from './Ranking'

const CASES = [['flat', 'stay flat'], ['slow', 'rise 2% a year'], ['steady', 'rise 4% a year']] as const
const WIDTH = 460
const HEIGHT = 190
const LEFT = 48
const RIGHT = 74
const TOP = 10
const BOTTOM = 24

/** Total cost of renting and of buying, year by year. */
export function Horizon({ block }: { block: HorizonBlock }) {
  const { open } = useShared()
  const [growth, setGrowth] = useState<(typeof CASES)[number][0]>('slow')
  const [at, setAt] = useState<number | null>(null)
  const buy = block.buy[growth]
  const top = Math.max(...block.rent, ...block.buy.flat) * 1.04
  const x = (i: number) => LEFT + (i / (block.years - 1)) * (WIDTH - LEFT - RIGHT)
  const y = (v: number) => TOP + (1 - v / top) * (HEIGHT - TOP - BOTTOM)
  const path = (values: number[]) => values.map((v, i) => `${x(i)},${y(v)}`).join(' ')
  const turn = block.break_even[growth]
  const last = block.years - 1
  // Keep the two end labels from sitting on each other.
  const apart = Math.abs(y(buy[last]!) - y(block.rent[last]!)) < 14
  const shift = (mine: number, other: number) => (apart ? (mine >= other ? -7 : 7) : 0)
  const step = top > 600_000 ? 250_000 : 100_000
  const ticks = Array.from({ length: Math.floor(top / step) + 1 }, (_, i) => i * step)

  return (
    <section className="block">
      <header>
        <h3>Rent or buy: {block.home ? <button className="link" onClick={() => open(block.home!)}>{block.title}</button> : block.title}</h3>
        <p className="quiet">
          {dollars(block.price)} against renting at {dollars(block.rent_month)} a month ({block.rent_basis})
        </p>
      </header>
      <fieldset className="choice">
        <legend>If prices</legend>
        {CASES.map(([key, label]) => (
          <label key={key}>
            <input type="radio" name={`growth-${block.title}`} checked={growth === key} onChange={() => setGrowth(key)} />
            {label}
          </label>
        ))}
      </fieldset>
      <p className="tip">
        {turn ? <>Buying costs less if you stay <strong>{turn} years</strong> or more.</> : <>Renting costs less for all {block.years} years shown.</>}
      </p>
      <svg
        className="horizon"
        viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
        role="img"
        aria-label={`Total cost over ${block.years} years: renting ${dollars(block.rent[last]!)}, buying ${dollars(buy[last]!)}`}
        onPointerMove={(event) => {
          const box = event.currentTarget.getBoundingClientRect()
          const place = ((event.clientX - box.left) / box.width) * WIDTH
          setAt(Math.max(0, Math.min(last, Math.round(((place - LEFT) / (WIDTH - LEFT - RIGHT)) * last))))
        }}
        onPointerLeave={() => setAt(null)}
      >
        {ticks.map((t) => (
          <g key={t}>
            <line x1={LEFT} x2={WIDTH - RIGHT} y1={y(t)} y2={y(t)} className="axis" />
            <text x={LEFT - 6} y={y(t) + 4} textAnchor="end">{t ? shortDollars(t) : '$0'}</text>
          </g>
        ))}
        {[0, Math.floor(last / 2), last].map((i) => (
          <text key={i} x={x(i)} y={HEIGHT - 6} textAnchor="middle">Year {i + 1}</text>
        ))}
        {at !== null && <line x1={x(at)} x2={x(at)} y1={TOP} y2={HEIGHT - BOTTOM} className="axis strong" />}
        <polyline points={path(block.rent)} className="line rent" />
        <polyline points={path(buy)} className="line" />
        {[[buy, 'dot'], [block.rent, 'dot rent']].map(([values, name]) => (
          <circle key={name as string} cx={x(at ?? last)} cy={y((values as number[])[at ?? last]!)} r="4" className={name as string} />
        ))}
        <text className="name" x={x(last) + 10} y={y(buy[last]!) + 4 + shift(buy[last]!, block.rent[last]!)}>Buying</text>
        <text className="name" x={x(last) + 10} y={y(block.rent[last]!) + 4 + shift(block.rent[last]!, buy[last]! + 1)}>Renting</text>
      </svg>
      <p className="trend-label">
        <span>Year {(at ?? last) + 1}</span>
        <span>Renting {dollars(block.rent[at ?? last]!)}</span>
        <span>Buying {dollars(buy[at ?? last]!)}</span>
      </p>
      <details className="notes">
        <summary>Every year as a table</summary>
        <table>
          <thead><tr><th>Year</th><th className="number">Renting</th>{CASES.map(([k, label]) => <th key={k} className="number">Buying, prices {label}</th>)}</tr></thead>
          <tbody>
            {block.rent.map((rent, i) => (
              <tr key={i}><td>{i + 1}</td><td className="number">{dollars(rent)}</td>{CASES.map(([k]) => <td key={k} className="number">{dollars(block.buy[k][i]!)}</td>)}</tr>
            ))}
          </tbody>
        </table>
      </details>
      <p className="quiet">{capital('totals count what you’d get back by selling. These are examples, not a forecast.')}</p>
      <Notes notes={block.notes} />
    </section>
  )
}
