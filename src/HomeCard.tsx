import { facts } from './format'
import { HomeArt } from './HomeArt'
import { useShared } from './shared'
import type { Home } from './types'

export function SaveButton({ home }: { home: Home }) {
  const { saved, toggleSaved } = useShared()
  const on = saved.has(home.id)
  return (
    <button
      className={`save ${on ? 'on' : ''}`}
      aria-pressed={on}
      aria-label={`Save ${home.address}`}
      onClick={(event) => {
        event.stopPropagation()
        toggleSaved(home)
      }}
    >
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M6 3.5h12v17l-6-4.6-6 4.6z" />
      </svg>
    </button>
  )
}

export function HomeCard({ home, note }: { home: Home; note?: string }) {
  const { open, hover, openHome } = useShared()
  return (
    <article
      className={`card ${openHome === home.id ? 'current' : ''}`}
      onMouseEnter={() => hover(home.id)}
      onMouseLeave={() => hover(null)}
    >
      <HomeArt home={home} />
      <SaveButton home={home} />
      <div className="card-text">
        <p className="price">
          {home.price_text}
          {home.previous_price && <s>${home.previous_price.toLocaleString('en-US')}</s>}
        </p>
        <p>{facts(home)}</p>
        <button className="cover" onClick={() => open(home.id)}>
          {home.address}
        </button>
        <p className="quiet">
          {home.area}
          {note && <span className="note">{note}</span>}
        </p>
      </div>
    </article>
  )
}
