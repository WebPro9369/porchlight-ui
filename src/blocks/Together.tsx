import { dollars, facts, plural } from '../format'
import { HomeArt } from '../HomeArt'
import { SaveButton } from '../HomeCard'
import { useShared } from '../shared'
import type { TogetherBlock } from '../types'
import { Notes } from './Ranking'

/** Homes for two people. The bars show what each person gives up against the home they'd pick alone. */
export function Together({ block }: { block: TogetherBlock }) {
  const { open, hover } = useShared()
  const most = Math.max(...block.homes.flatMap((h) => h.regret), 1)
  return (
    <section className="block ranking">
      <header>
        <h3>For {block.names.map((n) => (n === 'You' ? 'you' : n)).join(' and ')}</h3>
        <p className="quiet">
          {plural(block.considered, 'home')} weighed. The bars show what each of you gives up a month, in money and time, against your own
          favorite. Shorter is better.
        </p>
      </header>
      <ol>
        {block.homes.map((h, i) => (
          <li key={h.home.id} className={i === 0 ? 'first' : ''} onMouseEnter={() => hover(h.home.id)} onMouseLeave={() => hover(null)}>
            <HomeArt home={h.home} />
            <div className="rank-text">
              <p className="rank-top">
                <button className="cover" onClick={() => open(h.home.id)}>{h.home.address}</button>
                <strong>{dollars(h.monthly)} <small>a month</small></strong>
              </p>
              <p className="quiet">{h.home.area} · {h.home.price_text} · {facts(h.home)}</p>
              <dl className="gives">
                {block.names.map((name, who) => (
                  <div key={name}>
                    <dt>{name}</dt>
                    <dd className="give-bar"><span className={`fill-person-${who}`} style={{ width: `${(h.regret[who]! / most) * 100}%` }} /></dd>
                    <dd className="number">
                      {h.regret[who]! < 25 ? 'Close to ideal' : dollars(h.regret[who]!)}
                      <span className="quiet"> {h.hours[who]} h travel</span>
                    </dd>
                  </div>
                ))}
              </dl>
              <p className="badges">
                {i === 0 && <span>Best together</span>}
                {h.home.id === block.fairest && <span>Fairest split</span>}
              </p>
            </div>
            <SaveButton home={h.home} />
          </li>
        ))}
      </ol>
      <Notes notes={block.notes} />
    </section>
  )
}
