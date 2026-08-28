import { useEffect, useState } from 'react'
import { api } from './api'
import { capital, plural } from './format'
import { HomeCard } from './HomeCard'
import type { Filters, Home, Options } from './types'

const SORT_NAMES: Record<string, string> = {
  newest: 'Newest', price_low: 'Lowest price', price_high: 'Highest price', largest: 'Largest',
}
const PRICES = { sale: [350, 450, 550, 650, 800, 1000].map((k) => k * 1000), rent: [1500, 2000, 2500, 3000, 4000] }

export const NO_FILTERS: Filters = { deal: 'sale', areas: [], features: [], kinds: [], sort: 'newest' }

interface Props {
  options: Options | null
  filters: Filters
  onFilters: (filters: Filters) => void
  onHomes: (homes: Home[]) => void
}

export function Browse({ options, filters, onFilters, onHomes }: Props) {
  const [found, setFound] = useState<{ total: number; homes: Home[] } | null>(null)
  const [limit, setLimit] = useState(24)
  const [problem, setProblem] = useState('')

  useEffect(() => {
    let current = true
    api.homes(filters, limit).then(
      (result) => {
        if (!current) return
        setFound(result)
        setProblem('')
        onHomes(result.homes)
      },
      (error: Error) => current && setProblem(error.message),
    )
    return () => {
      current = false
    }
  }, [filters, limit, onHomes])

  const change = (part: Partial<Filters>) => {
    setLimit(24)
    onFilters({ ...filters, ...part })
  }
  const one = (list: string[]) => list[0] ?? ''
  const many = (value: string) => (value ? [value] : [])

  return (
    <div className="page">
      <header className="page-head">
        <h2>Browse homes</h2>
        <p className="quiet">{found ? plural(found.total, 'home') : 'Loading'}</p>
      </header>
      <div className="filters">
        <Choice label="Looking to" value={filters.deal} options={[['sale', 'Buy'], ['rent', 'Rent']]}
          onChange={(deal) => change({ deal: deal as Filters['deal'], price_max: undefined })} />
        <Choice label="Up to" value={String(filters.price_max ?? '')}
          options={[['', 'Any price'], ...PRICES[filters.deal].map((p): [string, string] => [String(p), `$${p.toLocaleString('en-US')}`])]}
          onChange={(p) => change({ price_max: Number(p) || undefined })} />
        <Choice label="Bedrooms" value={String(filters.beds_min ?? '')} options={[['', 'Any'], ...['1', '2', '3', '4', '5'].map((n): [string, string] => [n, `${n}+`])]}
          onChange={(n) => change({ beds_min: Number(n) || undefined })} />
        <Choice label="Type" value={one(filters.kinds)} options={[['', 'Any'], ...(options?.kinds ?? []).map((k): [string, string] => [k, capital(k)])]}
          onChange={(k) => change({ kinds: many(k) })} />
        <Choice label="Area" value={one(filters.areas)} options={[['', 'All areas'], ...(options?.areas ?? []).map((a): [string, string] => [a.name, a.name])]}
          onChange={(a) => change({ areas: many(a) })} />
        <Choice label="With" value={one(filters.features)} options={[['', 'Anything'], ...(options?.features ?? []).map((f): [string, string] => [f, capital(f)])]}
          onChange={(f) => change({ features: many(f) })} />
        <Choice label="Sort" value={filters.sort} options={(options?.sorts ?? ['newest']).map((s) => [s, SORT_NAMES[s] ?? s])}
          onChange={(sort) => change({ sort })} />
      </div>
      {problem && <p className="hint" role="alert">{problem}</p>}
      {found?.total === 0 && <p className="hint">No homes match. Try a higher price or fewer conditions.</p>}
      <div className="cards wide">{found?.homes.map((home) => <HomeCard key={home.id} home={home} />)}</div>
      {found && found.total > found.homes.length && (
        <button className="more" onClick={() => setLimit(limit + 24)}>Show more</button>
      )}
    </div>
  )
}

function Choice(props: { label: string; value: string; options: [string, string][]; onChange: (value: string) => void }) {
  return (
    <label>
      {props.label}
      <select value={props.value} onChange={(event) => props.onChange(event.target.value)}>
        {props.options.map(([value, name]) => <option key={value} value={value}>{name}</option>)}
      </select>
    </label>
  )
}
