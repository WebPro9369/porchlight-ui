import { useEffect, useState } from 'react'
import { api } from './api'
import { CostTable } from './blocks/BlockView'
import { Notes } from './blocks/Ranking'
import { capital, dollars, facts, plural } from './format'
import { HomeArt } from './HomeArt'
import { HomeCard, SaveButton } from './HomeCard'
import { useShared } from './shared'
import type { HomeDetails } from './types'

export function HomePanel({ id }: { id: string }) {
  const { open, ask, profile, listed, listHome, openList } = useShared()
  const [details, setDetails] = useState<HomeDetails | null>(null)
  const [problem, setProblem] = useState('')

  useEffect(() => {
    let current = true
    setProblem('')
    api.home(id).then(
      (d) => current && setDetails(d),
      (error: Error) => current && setProblem(error.message),
    )
    return () => {
      current = false
    }
  }, [id, profile])

  if (problem) return <p className="hint" role="alert">{problem}</p>
  if (details?.home.id !== id) return <p className="hint">Opening the home…</p>
  const { home } = details
  const parts = Object.entries(details.parts).map(([name, amount]) => ({ name, amount }))
  return (
    <article className="home-panel">
      <div className="hero">
        <HomeArt home={home} />
        <SaveButton home={home} />
        <button className="close" onClick={() => open(null)} aria-label="Close this home">×</button>
      </div>
      <h2>{home.address}</h2>
      <p className="quiet">{home.area}, {home.city} {home.zip} · made-up listing</p>
      <p className="price big">
        {home.price_text}
        {home.previous_price && <s>{dollars(home.previous_price)}</s>}
      </p>
      <p>{facts(home)} · {home.kind} · built {home.year_built} · listed {plural(home.days_listed, 'day')} ago</p>
      <p>{home.description}</p>
      <p className="chips">
        {[...(home.deal === 'sale' ? ['What is this home worth to me?', 'What would this cost with 10% down?'] : []), 'What should I check at this home?', 'What groceries are near this home?', 'Show me similar homes'].map((q) => (
          <button key={q} onClick={() => ask(q)}>{q}</button>
        ))}
      </p>
      {listed && (
        <p>
          {listed.has(home.id)
            ? <button className="link" onClick={openList}>On your shared list</button>
            : <button onClick={() => listHome(home.id)}>Add to the shared list</button>}
        </p>
      )}
      <CostTable title="Full monthly cost" cost={{ total: details.monthly, parts }} />
      <Notes notes={details.notes} />
      {details.travel.length > 0 && (
        <>
          <h3>Your regular trips</h3>
          <table>
            <tbody>
              {details.travel.map((t) => (
                <tr key={t.place}><td>{t.place}</td><td className="number">{t.minutes} min</td><td className="number">{t.miles} mi</td><td className="number">{t.hours_month} h a month</td></tr>
              ))}
            </tbody>
          </table>
        </>
      )}
      {home.features.length > 0 && (
        <>
          <h3>Features</h3>
          <ul className="tags">{home.features.map((f) => <li key={f}>{capital(f)}</li>)}</ul>
        </>
      )}
      <h3>Similar homes</h3>
      <div className="cards">{details.similar.map((h) => <HomeCard key={h.id} home={h} />)}</div>
    </article>
  )
}
