import { useEffect, useRef, useState } from 'react'
import { api } from '../api'
import { dollars, shortDollars } from '../format'
import { useShared } from '../shared'
import type { OfferBlock, OfferWay } from '../types'
import { Dial, Notes } from './Ranking'

/** The most a home is worth to this visitor, with dials for the price and a seller credit. The dials save nothing. */
export function Offer({ block: first }: { block: OfferBlock }) {
  const { open, hover } = useShared()
  const [block, setBlock] = useState(first)
  const start = { price: first.price, credit: first.credit }
  const [dials, setDials] = useState(start)
  const [problem, setProblem] = useState('')
  const turned = useRef(false)

  useEffect(() => {
    if (!turned.current) return
    let current = true
    const wait = setTimeout(() => {
      const rate = first.asked.includes('rate') ? first.ways.find((w) => w.kind === 'rate')?.rate : undefined
      api.offer({ home: first.home.id, against: [first.rival.home.id], ...dials, ...(rate ? { rate } : {}) }).then(
        (next) => {
          if (!current) return
          setBlock({ ...next, basis: first.basis })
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

  const turn = (change: Partial<typeof start>) => {
    turned.current = true
    setDials((old) => ({ ...old, ...change }))
  }
  const { home, limit } = block
  const rival = block.rival.home
  const changed = dials.price !== start.price || dials.credit !== start.credit
  const name = (id: string, address: string) => (
    <button className="link" onClick={() => open(id)} onMouseEnter={() => hover(id)} onMouseLeave={() => hover(null)}>{address}</button>
  )
  const top = Math.max(home.price, Math.min(limit ?? 0, home.price * 1.3))

  return (
    <section className="block offer">
      <header>
        <h3>Your limit for {name(home.id, home.address)}</h3>
        <p className="quiet">
          {block.held_by === 'limit' && block.monthly_limit
            ? <>The highest price that keeps it within {dollars(block.monthly_limit)} a month.</>
            : <>The price at which {name(rival.id, rival.address)} becomes the better choice for you. It’s the best of {block.basis}.</>}
        </p>
      </header>
      <div className="figures">
        <Figure label="Worth to you" value={limit ? `up to ${dollars(limit)}` : 'No price works'} />
        <Figure label="Asking price" value={dollars(home.price)} />
      </div>
      {limit && <Scale block={block} />}
      <div className="dials">
        <Dial label="If you paid" value={dials.price} show={dollars(dials.price)} min={Math.ceil((home.price * 0.7) / 1000) * 1000}
          max={Math.ceil((top * 1.1) / 1000) * 1000} step={1000} onChange={(price) => turn({ price })} />
        <Dial label="Money from the seller" value={dials.credit} show={dollars(dials.credit)} min={1000}
          max={Math.max(Math.ceil(first.credit_most / 1000) * 1000, first.credit)} step={1000} onChange={(credit) => turn({ credit })} />
        {changed && <button className="link" onClick={() => { setDials(start); turned.current = false; setBlock(first) }}>Reset</button>}
      </div>
      {problem && <p className="hint" role="alert">{problem}</p>}
      <p className="tip" aria-live="polite">
        At {dollars(block.price)} it is <strong>{dollars(Math.abs(block.ahead))} a month {block.ahead >= 0 ? 'better' : 'worse'}</strong> for you
        than {rival.address}, all in.
      </p>
      <table>
        <thead>
          <tr><th>What {dollars(block.credit)} from the seller does</th><th className="number">Saved monthly</th><th className="number">Saved in cash</th></tr>
        </thead>
        <tbody>
          {block.ways.filter((w) => w.kind !== 'rate').map((w) => <Way key={w.kind} way={w} />)}
        </tbody>
        <tbody>{block.ways.filter((w) => w.kind === 'rate').map((w) => <Way key={w.kind} way={w} />)}</tbody>
      </table>
      {block.credit > block.credit_most && (
        <p className="quiet">Most loans allow at most {dollars(block.credit_most)} of credit with this down payment. A lower price has no such limit.</p>
      )}
      {block.not_counted.map((text) => <p key={text} className="quiet">{text}</p>)}
      <p className="quiet">This is what the home is worth to you. It isn’t its market value, or advice on what to offer.</p>
      <Notes notes={block.notes} />
    </section>
  )
}

function Figure({ label, value }: { label: string; value: string }) {
  return <div className="figure"><span className="quiet">{label}</span><strong>{value}</strong></div>
}

const saves = (amount: number) => (amount > 0 ? dollars(amount) : '–')

function Way({ way }: { way: OfferWay }) {
  const label = {
    price: 'As a lower price',
    points: `As a credit for a lower rate, about ${way.rate}%`,
    closing: 'As a credit for closing costs',
    rate: `For comparison, a loan at ${way.rate}%`,
  }[way.kind]
  return <tr><td>{label}</td><td className="number">{saves(way.monthly)}</td><td className="number">{saves(way.cash)}</td></tr>
}

/** Where the limit, its likely range and the asking price sit. */
function Scale({ block }: { block: OfferBlock }) {
  const limit = block.limit!
  const [low, high] = [block.range[0] ?? limit, block.range[1] ?? limit]
  const marks = [low, high, limit, block.home.price, block.price]
  const pad = (Math.max(...marks) - Math.min(...marks)) * 0.12 + 1000
  const from = Math.min(...marks) - pad
  const at = (v: number) => `${((v - from) / (Math.max(...marks) + pad - from)) * 100}%`
  return (
    <figure className="scale">
      <div className="scale-line" role="img" aria-label={`Your limit is likely between ${dollars(low)} and ${dollars(high)}. The asking price is ${dollars(block.home.price)}.`}>
        <span className="scale-range" style={{ left: at(low), width: `calc(${at(high)} - ${at(low)})` }} />
        <span className="scale-limit" style={{ left: at(limit) }} />
        <span className="scale-price" style={{ left: at(block.price) }} />
      </div>
      <figcaption className="quiet">
        <span><i className="scale-range" /> {shortDollars(low)} to {shortDollars(high)} in 8 of 10 tests of the assumptions</span>
        <span><i className="scale-limit" /> Your limit</span>
        <span><i className="scale-price" /> {block.price === block.home.price ? 'Asking price' : 'The price you set'}</span>
      </figcaption>
    </figure>
  )
}
