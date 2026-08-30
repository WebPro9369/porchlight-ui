import { useState } from 'react'
import { api } from '../api'
import { capital, clock, dollars, facts, length } from '../format'
import { useShared } from '../shared'
import type { ReportBlock, ReportHome } from '../types'
import { Notes } from './Ranking'

const PLACES = ['First', 'Second', 'Third']

/** The decision on one page, which the agent also draws as a PDF. `saved` means all the saved homes, whichever they are by then. */
export function Report({ block, saved = false }: { block: ReportBlock; saved?: boolean }) {
  const { open, hover } = useShared()
  const [busy, setBusy] = useState(false)
  const [problem, setProblem] = useState('')
  const best = block.homes.find((h) => h.home.id === block.best)!
  const rent = best.home.deal === 'rent'
  const rows: [string, (h: ReportHome) => string][] = [
    [rent ? 'Rent' : 'Asking price', (h) => h.home.price_text],
    ['Full monthly cost', (h) => dollars(h.monthly) + (h.over_limit ? `, ${dollars(h.over_limit)} over your limit` : '')],
    ['Size', (h) => facts(h.home)],
    ...block.names.flatMap((name, i): typeof rows =>
      block.homes.some((h) => h.hours[i])
        ? [[block.names.length === 1 ? 'Travel a month' : i === 0 ? 'Your travel a month' : `${name}’s travel a month`, (h) => `${h.hours[i]} hours`]]
        : []),
    ...(block.homes.some((h) => h.missing.length) ? [['Wishes not listed', (h: ReportHome) => capital(h.missing.join(', ')) || 'None'] as typeof rows[0]] : []),
    ...(rent ? [] : [['Price to come first', (h: ReportHome) => worth(h, h === best)] as typeof rows[0]]),
    ...(block.homes.some((h) => h.wins !== null) ? [['Came first in tests', (h: ReportHome) => `${Math.round((h.wins ?? 0) * 100)} of 100`] as typeof rows[0]] : []),
    ...(block.homes.some((h) => h.votes)
      ? [['Votes', (h: ReportHome) => (h.votes ? `You ${h.votes.mine}, ${block.voter} ${h.votes.theirs ?? 'not yet'}` : 'Not voted yet')] as typeof rows[0]] : []),
  ]

  const download = async () => {
    setBusy(true)
    setProblem('')
    try {
      const link = document.createElement('a')
      link.href = URL.createObjectURL(await api.reportPdf(saved ? [] : block.asked, block.about))
      link.download = `porchlight-report-${block.date}.pdf`
      link.click()
      setTimeout(() => URL.revokeObjectURL(link.href), 60_000)
    } catch (error) {
      setProblem((error as Error).message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className="block report">
      <header>
        <h3>{block.headline}</h3>
        <p>{block.why}</p>
        <p className="quiet">Compared: {block.basis}.{block.left_out.length > 0 && ` Left out: ${block.left_out.join(' and ')}.`}</p>
      </header>
      <p className="chips"><button className="primary" disabled={busy} onClick={() => void download()}>{busy ? 'Drawing the page…' : 'Download as a PDF'}</button></p>
      {problem && <p className="hint" role="alert">{problem}</p>}
      <div className="scroll">
        <table className="compare">
          <thead>
            <tr>
              <td />
              {block.homes.map((h) => (
                <th key={h.home.id} scope="col" onMouseEnter={() => hover(h.home.id)} onMouseLeave={() => hover(null)}>
                  <button className="link" onClick={() => open(h.home.id)}>{h.home.address}</button>
                  <span className={h === best ? 'lamp' : 'quiet'}>{PLACES[h.place - 1] ?? `Number ${h.place}`}</span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map(([label, value]) => (
              <tr key={label}><th scope="row">{label}</th>{block.homes.map((h) => <td key={h.home.id}>{value(h)}</td>)}</tr>
            ))}
          </tbody>
        </table>
      </div>
      <ul className="points">{block.homes.map((h) => h.against && <li key={h.home.id}>{h.against}</li>)}</ul>
      <h4>What would change the answer</h4>
      <ul className="points">{block.changes.length ? block.changes.map((c) => <li key={c.kind}>{c.text}</li>) : <li>{block.tested}</li>}</ul>
      <h4>Check at {best.home.address}</h4>
      <ul className="points">{block.checks.map((c) => <li key={c}>{c}</li>)}</ul>
      <h4>See them in one trip</h4>
      <p>
        {block.visits.stops.map((s) => `${clock(s.arrive)} ${s.address}`).join(', ')}. Done by {clock(block.visits.finish)}, with{' '}
        {length(block.visits.driving)} of driving. Nothing is booked.
      </p>
      <p className="quiet">
        The PDF uses your priorities{block.voter && ' and votes'} as they are when you download it{block.voter && `. It shows how ${block.voter} voted, so think before you pass it on`}.
      </p>
      <Notes notes={block.notes} />
    </section>
  )
}

const worth = (h: ReportHome, best: boolean) => (h.worth === null ? 'No price would do' : best ? `Up to ${dollars(h.worth)}` : `${dollars(h.worth)} or less`)
