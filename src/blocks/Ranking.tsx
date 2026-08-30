import { useEffect, useRef, useState } from 'react'
import { api } from '../api'
import { dollars, facts, plural } from '../format'
import { HomeArt } from '../HomeArt'
import { SaveButton } from '../HomeCard'
import { LifeBar, LifeLegend, lifeParts } from '../LifeBar'
import { useShared } from '../shared'
import type { RankingBlock } from '../types'

interface Dials {
  hour_value: number
  trips: number
  down_percent: number
}

/** The ranking, with dials that rerank it straight away. The dials are what-ifs and save nothing. */
export function Ranking({ block: first }: { block: RankingBlock }) {
  const { open, hover, editProfile } = useShared()
  const [block, setBlock] = useState(first)
  const places = first.settings.places
  const trips = places.reduce((sum, p) => sum + p.trips, 0) / (places.length || 1)
  const forSale = first.homes[0]?.home.deal === 'sale'
  const middle = [...first.homes].map((s) => s.home.price).sort((a, b) => a - b)[Math.floor(first.homes.length / 2)] ?? 0
  const start: Dials = {
    hour_value: first.settings.hour_value,
    trips,
    down_percent:
      first.settings.down_payment === null ? first.settings.down_percent : Math.round((first.settings.down_payment / middle) * 100),
  }
  const [dials, setDials] = useState(start)
  const [problem, setProblem] = useState('')
  const turned = useRef(false)

  useEffect(() => {
    if (!turned.current) return
    let current = true
    const wait = setTimeout(() => {
      const changes = {
        hour_value: dials.hour_value,
        ...(places.length && dials.trips !== start.trips ? { trips: dials.trips } : {}),
        ...(forSale && dials.down_percent !== start.down_percent
          ? { down_payment: Math.round((middle * dials.down_percent) / 100) }
          : first.settings.down_payment !== null
            ? { down_payment: first.settings.down_payment }
            : {}),
      }
      api.rank(first.homes.map((s) => s.home.id), changes).then(
        (next) => {
          if (!current) return
          setBlock(next)
          setProblem('')
        },
        (error: Error) => current && setProblem(error.message),
      )
    }, 160)
    return () => {
      current = false
      clearTimeout(wait)
    }
    // The first block never changes for a given message.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dials])

  const turn = (change: Partial<Dials>) => {
    turned.current = true
    setDials((old) => ({ ...old, ...change }))
  }
  const parts = block.homes.map((s) => lifeParts(s, block.settings.hour_value))
  const max = Math.max(...block.homes.map((s) => s.life_cost), 1)
  const tip = block.tipping_point
  const address = (id: string) => block.homes.find((s) => s.home.id === id)?.home.address
  const changed = Object.keys(start).some((k) => start[k as keyof Dials] !== dials[k as keyof Dials])

  return (
    <section className="block ranking">
      <header>
        <h3>Best for you, in money and time</h3>
        <p className="quiet">
          {plural(first.considered, 'home')} weighed. Each bar is a month of living there.
        </p>
      </header>
      <div className="dials">
        <Dial label="An hour is worth" value={dials.hour_value} show={`$${Math.round(dials.hour_value)}`} max={150} step={5}
          disabled={!places.length} onChange={(hour_value) => turn({ hour_value })} />
        {places.length > 0 && (
          <Dial label={places.length === 1 ? `Trips to ${places[0]!.name}` : 'Trips to each place'} value={dials.trips}
            show={`${Math.round(dials.trips * 10) / 10} a week`} max={7} step={1} onChange={(t) => turn({ trips: t })} />
        )}
        {forSale && (
          <Dial label="Down payment" value={dials.down_percent} show={`${dials.down_percent}%`} max={60} step={5}
            onChange={(down_percent) => turn({ down_percent })} />
        )}
        {changed && (
          <button className="link" onClick={() => { setDials(start); turned.current = false; setBlock(first) }}>
            Reset
          </button>
        )}
      </div>
      {!places.length && (
        <p className="hint">
          Travel isn’t counted yet. <button className="link" onClick={editProfile}>Add where you go most weeks</button>
        </p>
      )}
      {first.settings.learned.length > 0 && <p className="quiet">Using what your choices show: {first.settings.learned.join('; ')}.</p>}
      {problem && <p className="hint" role="alert">{problem}</p>}
      <LifeLegend parts={parts} />
      <ol>
        {block.homes.map((s, i) => (
          <li key={s.home.id} onMouseEnter={() => hover(s.home.id)} onMouseLeave={() => hover(null)} className={i === 0 ? 'first' : ''}>
            <HomeArt home={s.home} />
            <div className="rank-text">
              <p className="rank-top">
                <button className="cover" onClick={() => open(s.home.id)}>{s.home.address}</button>
                {!!block.moved[s.home.id] && (
                  <span className="moved">{block.moved[s.home.id]! > 0 ? '▲' : '▼'} {Math.abs(block.moved[s.home.id]!)}</span>
                )}
                <strong>{dollars(s.life_cost)}</strong>
              </p>
              <LifeBar parts={parts[i]!} max={max} />
              <p className="quiet">
                {s.home.area} · {s.home.price_text} · {facts(s.home)}
              </p>
              <p className="quiet">
                {dollars(s.monthly)} a month
                {s.travel.length > 0 && ` and ${s.hours} hours of travel`}
                {s.missing.length > 0 && ` · no ${s.missing.join(', ')}`}
              </p>
              <p className="badges">
                {s.badges.map((b) => <span key={b}>{b}</span>)}
                {s.over_limit > 0 && <span className="over">{dollars(s.over_limit)} over your limit</span>}
              </p>
            </div>
            <SaveButton home={s.home} />
          </li>
        ))}
      </ol>
      <p>{block.verdict}</p>
      {tip && (
        <p className="tip">
          <strong>{address(tip.home)}</strong> takes the lead if an hour is worth {tip.direction === 'above' ? 'more' : 'less'} than{' '}
          <strong>${tip.hour_value}</strong> to you.
        </p>
      )}
      <Notes notes={block.notes} />
    </section>
  )
}

export function Dial(props: {
  label: string; value: number; show: string; min?: number; max: number; step: number; disabled?: boolean; onChange: (value: number) => void
}) {
  return (
    <label className="dial">
      <span>
        {props.label} <b>{props.show}</b>
      </span>
      <input type="range" min={props.min ?? 0} max={props.max} step={props.step} value={props.value} disabled={props.disabled}
        onChange={(event) => props.onChange(Number(event.target.value))} />
    </label>
  )
}

export function Notes({ notes }: { notes: string[] }) {
  if (!notes.length) return null
  return (
    <details className="notes">
      <summary>What these numbers assume</summary>
      <ul>{notes.map((note) => <li key={note}>{note}</li>)}</ul>
    </details>
  )
}
