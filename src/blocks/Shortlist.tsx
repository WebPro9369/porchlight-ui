import { capital, dollars } from '../format'
import { useShared } from '../shared'
import type { ShortlistBlock, Standing, VoteChoice } from '../types'
import { Notes } from './Ranking'

export const heading = (state: Standing, partner: string | null): string =>
  ({
    you: 'Waiting for your vote',
    split: 'You disagree',
    both: 'You both want these',
    maybe: 'Still open',
    them: partner ? `Waiting for ${partner}` : 'You voted',
    out: 'Probably out',
  })[state]

export const Ballot = ({ who, vote }: { who: string; vote: VoteChoice }) => <span className={`ballot ${vote}`}>{who}: {capital(vote)}</span>

/** How the votes stood when the question was asked. The list itself, with comments, is on its own page. */
export function Shortlist({ block }: { block: ShortlistBlock }) {
  const { open, hover, openList } = useShared()
  const states = [...new Set(block.homes.map((h) => h.state))]
  return (
    <section className="block">
      <header>
        <h3>{block.partner ? `You and ${block.partner}` : 'Your shared list'}</h3>
        <p className="quiet">How the votes stood when you asked.</p>
      </header>
      {states.map((state) => (
        <div key={state}>
          <h4>{heading(state, block.partner)}</h4>
          <ul className="votes">
            {block.homes.filter((h) => h.state === state).map((h) => (
              <li key={h.home.id} onMouseEnter={() => hover(h.home.id)} onMouseLeave={() => hover(null)}>
                <button className="link" onClick={() => open(h.home.id)}>{h.home.address}</button>
                <span className="quiet">{dollars(h.monthly)} a month</span>
                {h.mine && <Ballot who="You" vote={h.mine} />}
                {h.theirs && block.partner && <Ballot who={block.partner} vote={h.theirs} />}
              </li>
            ))}
          </ul>
        </div>
      ))}
      <p className="chips"><button onClick={openList}>Open the shared list</button></p>
      <Notes notes={block.notes} />
    </section>
  )
}
