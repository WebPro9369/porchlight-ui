import { useState } from 'react'
import { capital, dollars, facts, plural } from '../format'
import { HomeCard } from '../HomeCard'
import { useShared } from '../shared'
import type { Block, Cost, Scored } from '../types'
import { Learned } from '../Taste'
import { Horizon } from './Horizon'
import { Offer } from './Offer'
import { Notes, Ranking } from './Ranking'
import { Report } from './Report'
import { Shortlist } from './Shortlist'
import { Together } from './Together'
import { Tour } from './Tour'

export function BlockView({ block }: { block: Block }) {
  const { open, ask, editProfile } = useShared()
  switch (block.type) {
    case 'homes':
      return (
        <section className="block">
          <header>
            <h3>{plural(block.total, 'home')}</h3>
            <p className="quiet">{capital(block.title)}</p>
          </header>
          <div className="cards">
            {block.homes.map((home) => (
              <HomeCard key={home.id} home={home} note={block.minutes?.[home.id] ? `${block.minutes[home.id]} min` : undefined} />
            ))}
          </div>
        </section>
      )
    case 'empty':
      return (
        <section className="block">
          <h3>Nothing matches yet</h3>
          <p className="quiet">{capital(block.title)}</p>
          {block.ideas.length > 0 && (
            <p className="chips">
              {block.ideas.map((idea) => (
                <button key={idea} onClick={() => ask(`Try it ${idea}`)}>{capital(idea)}</button>
              ))}
            </p>
          )}
        </section>
      )
    case 'home':
      return (
        <section className="block">
          <div className="cards one"><HomeCard home={block.home} /></div>
          <CostTable cost={block.cost} title="Full monthly cost" />
        </section>
      )
    case 'ranking':
      return <Ranking block={block} />
    case 'together':
      return <Together block={block} />
    case 'tour':
      return <Tour block={block} />
    case 'shortlist':
      return <Shortlist block={block} />
    case 'report':
      return <Report block={block} />
    case 'offer':
      return <Offer block={block} />
    case 'horizon':
      return <Horizon block={block} />
    case 'learning':
      return (
        <section className="block">
          <h3>What your choices show</h3>
          <Learned learning={block} />
        </section>
      )
    case 'comparison':
      return <Comparison homes={block.homes} best={block.best} tradeOffs={block.trade_offs} />
    case 'cost':
      return (
        <section className="block">
          <header>
            <h3>{block.home ? <button className="link" onClick={() => open(block.home)}>{block.title}</button> : block.title}</h3>
            {block.price !== undefined && (
              <p className="quiet">
                {dollars(block.price)} price, {dollars(block.down_payment!)} down, {block.rate}% for {block.years} years
              </p>
            )}
          </header>
          <CostTable cost={block.cost} title="Every month" />
          <Notes notes={block.notes} />
        </section>
      )
    case 'affordability':
      return (
        <section className="block">
          <h3>What fits your budget</h3>
          <div className="figures">
            <Figure label="Comfortable" value={dollars(block.comfortable_price)} note={`about ${dollars(block.comfortable_payment)} a month`} />
            <Figure label="Upper limit" value={dollars(block.stretch_price)} note={`about ${dollars(block.stretch_payment)} a month`} />
            <Figure label="Cash needed" value={dollars(block.cash_needed)} note={`${dollars(block.down_payment)} down, plus closing`} />
          </div>
          <p className="quiet">
            From {dollars(block.income)} a year, {dollars(block.monthly_debts)} a month in debts and {dollars(block.savings)} saved. Mostly
            limited by {block.limit}.
          </p>
          <Notes notes={block.notes} />
        </section>
      )
    case 'rates':
      return (
        <section className="block">
          <header>
            <h3>National average mortgage rates</h3>
            <p className="quiet">Week of {block.as_of}</p>
          </header>
          <div className="figures">
            {Object.entries(block.rates).map(([years, rate]) => (
              <Figure key={years} label={`${years}-year fixed`} value={`${rate}%`} note={`${block.year_ago[years]}% a year ago`} />
            ))}
          </div>
        </section>
      )
    case 'travel':
      return (
        <section className="block">
          <h3>Drive times</h3>
          <table>
            <thead><tr><th>Home</th><th>To</th><th className="number">One way</th><th className="number">Miles</th></tr></thead>
            <tbody>
              {block.rows.flatMap((row) =>
                row.travel.map((t) => (
                  <tr key={row.home.id + t.place}>
                    <td><button className="link" onClick={() => open(row.home.id)}>{row.home.address}</button></td>
                    <td>{t.place}</td>
                    <td className="number">{t.minutes} min</td>
                    <td className="number">{t.miles}</td>
                  </tr>
                )),
              )}
            </tbody>
          </table>
          {block.rows.some((r) => r.travel.some((t) => t.estimated)) && (
            <p className="quiet">Estimated from distance, for weekday traffic.</p>
          )}
        </section>
      )
    case 'nearby':
      return (
        <section className="block">
          <header>
            <h3>{capital(block.kind)} near {block.around.name}</h3>
            <p className="quiet">Straight-line miles</p>
          </header>
          <table>
            <tbody>
              {block.places.map((p) => (
                <tr key={p.name}><td>{p.name}</td><td className="number">{p.miles} mi</td></tr>
              ))}
            </tbody>
          </table>
        </section>
      )
    case 'area':
      return (
        <section className="block">
          {block.areas.length > 0 && (
            <>
              <h3>Areas side by side</h3>
              <table>
                <thead>
                  <tr><th>Area</th><th className="number">Median value</th><th className="number">Median rent</th><th className="number">Median year built</th></tr>
                </thead>
                <tbody>
                  {block.areas.map((a) => (
                    <tr key={a.name}>
                      <td>{a.name} <span className="quiet">{a.zip}</span></td>
                      <td className="number">{dollars(a.median_home_value)}</td>
                      <td className="number">{dollars(a.median_rent)}</td>
                      <td className="number">{a.median_year_built}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </>
          )}
          <PriceTrend points={block.price_index} change={block.change} />
        </section>
      )
    case 'profile':
      return (
        <section className="block row">
          <p>
            {block.profile.places.length > 0
              ? `Counting ${block.profile.places.map((p) => `${p.name} (${plural(p.trips, 'trip')} a week)`).join(', ')}.`
              : 'Your priorities are updated.'}
            {block.profile.wishes.length > 0 && ` Nice to have: ${block.profile.wishes.join(', ')}.`}
            {block.profile.partner &&
              ` ${block.profile.partner.name}: ${[...block.profile.partner.places.map((p) => p.name), ...block.profile.partner.wishes].join(', ') || 'nothing yet'}.`}
          </p>
          <button className="link" onClick={editProfile}>Edit</button>
        </section>
      )
    case 'saved':
      return (
        <section className="block row">
          <p>{block.saved ? 'Saved' : 'Removed'} <button className="link" onClick={() => open(block.home.id)}>{block.home.address}</button></p>
        </section>
      )
  }
}

function Figure({ label, value, note }: { label: string; value: string; note: string }) {
  return (
    <div className="figure">
      <span className="quiet">{label}</span>
      <strong>{value}</strong>
      <span className="quiet">{note}</span>
    </div>
  )
}

export function CostTable({ cost, title }: { cost: Cost; title: string }) {
  const most = Math.max(...cost.parts.map((p) => p.amount), 1)
  return (
    <table className="cost">
      <thead><tr><th>{title}</th><th aria-hidden="true" /><th className="number total">{dollars(cost.total)}</th></tr></thead>
      <tbody>
        {cost.parts.map((p) => (
          <tr key={p.name}>
            <td>{p.name}</td>
            <td className="meter"><span className="fill-money" style={{ width: `${(p.amount / most) * 100}%` }} /></td>
            <td className="number">{dollars(p.amount)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}

function Comparison({ homes, best, tradeOffs }: { homes: Scored[]; best: string; tradeOffs: string[] }) {
  const { open } = useShared()
  const features = [...new Set(homes.flatMap((s) => s.home.features))].sort()
  const rows: [string, (s: Scored) => string][] = [
    ['Price', (s) => s.home.price_text],
    ['Full monthly cost', (s) => dollars(s.monthly)],
    ...(homes.some((s) => s.travel.length) ? [['Travel a month', (s: Scored) => `${s.hours} hours`] as [string, (s: Scored) => string]] : []),
    ['Size', (s) => facts(s.home)],
    ['Type', (s) => capital(s.home.kind)],
    ['Area', (s) => s.home.area],
    ['Built', (s) => String(s.home.year_built)],
    ['HOA', (s) => (s.home.hoa ? `${dollars(s.home.hoa)} a month` : 'None')],
  ]
  return (
    <section className="block">
      <h3>Side by side</h3>
      <div className="scroll">
        <table className="compare">
          <thead>
            <tr>
              <td />
              {homes.map((s) => (
                <th key={s.home.id} scope="col">
                  <button className="link" onClick={() => open(s.home.id)}>{s.home.address}</button>
                  {s.home.id === best && <span className="lamp">Best for you</span>}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map(([label, value]) => (
              <tr key={label}><th scope="row">{label}</th>{homes.map((s) => <td key={s.home.id}>{value(s)}</td>)}</tr>
            ))}
            {features.map((feature) => (
              <tr key={feature}>
                <th scope="row">{capital(feature)}</th>
                {homes.map((s) => (
                  <td key={s.home.id} className={s.home.features.includes(feature) ? '' : 'quiet'}>
                    {s.home.features.includes(feature) ? 'Yes' : 'No'}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {tradeOffs.map((t) => <p key={t}>{t}</p>)}
    </section>
  )
}

function PriceTrend({ points, change }: { points: [string, number][]; change: { year: number; five_years: number } }) {
  const [at, setAt] = useState<number | null>(null)
  const values = points.map((p) => p[1])
  const low = Math.min(...values) * 0.96
  const high = Math.max(...values) * 1.02
  const x = (i: number) => 4 + (i / (points.length - 1)) * 392
  const y = (v: number) => 96 - ((v - low) / (high - low)) * 88
  const shown = points[at ?? points.length - 1]!
  const spot = at ?? points.length - 1
  const signed = (n: number) => `${n > 0 ? 'up' : 'down'} ${Math.abs(n)}%`
  return (
    <div className="trend">
      <h3>Metro Austin house prices</h3>
      <p className="quiet">{capital(signed(change.year))} over a year, {signed(change.five_years)} over five. Past figures, not a forecast.</p>
      <svg
        viewBox="0 0 400 100"
        role="img"
        aria-label={`House price index from ${points[0]![0]} to ${points.at(-1)![0]}`}
        onPointerMove={(event) => {
          const box = event.currentTarget.getBoundingClientRect()
          const i = Math.round(((event.clientX - box.left) / box.width) * (points.length - 1))
          setAt(Math.max(0, Math.min(points.length - 1, i)))
        }}
        onPointerLeave={() => setAt(null)}
      >
        <line x1="4" x2="396" y1="96" y2="96" className="axis" />
        <polyline points={points.map((p, i) => `${x(i)},${y(p[1])}`).join(' ')} className="line" />
        <line x1={x(spot)} x2={x(spot)} y1="8" y2="96" className="axis" />
        <circle cx={x(spot)} cy={y(shown[1])} r="4" className="dot" />
      </svg>
      <p className="trend-label">
        <span className="quiet">{points[0]![0].slice(0, 4)}</span>
        <span>{quarter(shown[0])}: index {shown[1].toFixed(0)}</span>
        <span className="quiet">{points.at(-1)![0].slice(0, 4)}</span>
      </p>
    </div>
  )
}

const quarter = (day: string) => `Q${Math.floor((Number(day.slice(5, 7)) - 1) / 3) + 1} ${day.slice(0, 4)}`
