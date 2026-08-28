import { useCallback, useEffect, useState } from 'react'
import { api, ApiError } from './api'
import { capital, dollars, facts, plural } from './format'
import { HomeArt } from './HomeArt'
import type { Learning, Scored } from './types'

const NAMES: Record<string, string> = { hour: 'An hour of your time', space: '100 more sqft' }
const TOP = 300

/** What the choices so far show: a likely range for each thing, and a dot for the best guess. */
export function Learned({ learning }: { learning: Learning }) {
  const sure = learning.estimates.filter((e) => e.sure)
  if (!sure.length)
    return <p className="quiet">{learning.choices ? `${plural(learning.choices, 'choice')} so far. Too few to be sure of anything yet.` : 'No choices yet.'}</p>
  const place = (v: number) => `${Math.min(100, (v / TOP) * 100)}%`
  return (
    <div className="learned">
      <p className="quiet">From {plural(learning.choices, 'choice')}. The bar is the likely range and the dot is the best guess.</p>
      <ul>
        {sure.map((e) => (
          <li key={e.name}>
            <span>{NAMES[e.name] ?? capital(e.name)}</span>
            <span className="range" role="img" aria-label={`Likely ${dollars(e.low)} to ${dollars(e.high)}`}>
              <i style={{ left: place(e.low), right: `calc(100% - ${place(e.high)})` }} />
              <b style={{ left: place(e.value) }} />
            </span>
            <span className="number">{dollars(e.value)}{e.name === 'hour' ? '' : ' a month'}</span>
          </li>
        ))}
      </ul>
    </div>
  )
}

/** "Which would you rather?" The agent picks the pair that would teach it the most. */
export function Taste({ onPlaces, hasPlaces }: { onPlaces: () => void; hasPlaces: boolean }) {
  const [learning, setLearning] = useState<Learning | null>(null)
  const [pair, setPair] = useState<Scored[] | null>(null)
  const [deal, setDeal] = useState<'sale' | 'rent'>('sale')
  const [problem, setProblem] = useState('')
  const [busy, setBusy] = useState(false)

  const next = useCallback(async () => {
    try {
      setPair(await api.question(deal))
      setProblem('')
    } catch (error) {
      setPair(null)
      setProblem(error instanceof ApiError && error.status === 404 ? 'That’s every useful question for now.' : (error as Error).message)
    }
  }, [deal])
  useEffect(() => void api.learning().then(setLearning, (e: Error) => setProblem(e.message)), [])
  useEffect(() => void next(), [next, hasPlaces])

  async function choose(chosen: Scored, over: Scored) {
    setBusy(true)
    try {
      setLearning(await api.choose(chosen.home.id, over.home.id))
      await next()
    } catch (error) {
      setProblem((error as Error).message)
    } finally {
      setBusy(false)
    }
  }

  async function forget() {
    try {
      await api.forgetChoices()
      setLearning(await api.learning())
      await next()
    } catch (error) {
      setProblem((error as Error).message)
    }
  }

  return (
    <div className="page taste">
      <header className="page-head">
        <h2>Which would you rather have?</h2>
        <select value={deal} aria-label="Buying or renting" onChange={(e) => setDeal(e.target.value as 'sale' | 'rent')}>
          <option value="sale">Buying</option>
          <option value="rent">Renting</option>
        </select>
      </header>
      <p>Pick the home you’d take at that price. Five to ten picks are enough to see what your time, space and favorite features are worth to you, and every ranking will use it.</p>
      {!hasPlaces && <p className="hint">Travel isn’t part of these yet. <button className="link" onClick={onPlaces}>Add where you go most weeks</button></p>}
      {problem && <p className="hint" role="alert">{problem}</p>}
      {pair && (
        <div className="pair">
          {pair.map((s, i) => (
            <button key={s.home.id} disabled={busy} onClick={() => void choose(s, pair[1 - i]!)}>
              <HomeArt home={s.home} />
              <strong className="price">{dollars(s.monthly)} a month</strong>
              <span>{facts(s.home)}</span>
              {s.travel.map((t) => <span key={t.place}>{t.minutes} min to {t.place}</span>)}
              <span className="quiet">{s.home.price_text} {s.home.kind} in {s.home.area}</span>
              <span className="tags">{s.home.features.map((f) => <span key={f}>{capital(f)}</span>)}</span>
            </button>
          ))}
        </div>
      )}
      <p className="chips">
        {pair && <button disabled={busy} onClick={() => void next()}>Can’t decide</button>}
      </p>
      {learning && (
        <section className="block">
          <h3>What your choices show</h3>
          <Learned learning={learning} />
          {learning.choices > 0 && <p><button className="link" onClick={() => void forget()}>Forget my choices</button></p>}
        </section>
      )}
    </div>
  )
}
