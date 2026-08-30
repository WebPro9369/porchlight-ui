import { Fragment, useEffect, useState, type FormEvent } from 'react'
import { api } from './api'
import { Notes } from './blocks/Ranking'
import { Ballot, heading } from './blocks/Shortlist'
import { capital, dollars, facts, plural } from './format'
import { HomeArt } from './HomeArt'
import { useShared } from './shared'
import type { Home, ListComment, SharedHome, SharedList, VoteChoice } from './types'
import type { SharingState } from './useSharedList'

const LOCAL = ['localhost', '127.0.0.1'].includes(location.hostname)
const day = (iso: string) => new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
const moment = (iso: string) => new Date(iso).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })

interface Props {
  sharing: SharingState
  saved: Home[]
  invite: string | null
  onInviteDone: () => void
  keepDays: number | null
}

/** Two people, one list of homes. Each votes and comments, and the page shows where they agree. */
export function Sharing({ sharing, saved, invite, onInviteDone, keepDays }: Props) {
  const { list, ready, problem } = sharing
  return (
    <div className="page sharing">
      <header className="page-head"><h2>{list?.partner ? `You and ${list.partner}` : 'Shared list'}</h2></header>
      {problem && <p className="hint" role="alert">{problem}</p>}
      {invite ? <Join invite={invite} sharing={sharing} onDone={onInviteDone} />
        : list ? <List list={list} sharing={sharing} saved={saved} />
        : ready && <Start sharing={sharing} saved={saved} />}
      {keepDays && <p className="quiet">A shared list is deleted {plural(keepDays, 'day')} after its last change.</p>}
    </div>
  )
}

function NameField({ value, onChange }: { value: string; onChange: (name: string) => void }) {
  return (
    <label>Your first name
      <input value={value} required maxLength={30} autoComplete="given-name" title="Letters only" onChange={(e) => onChange(e.target.value)} />
    </label>
  )
}

function Start({ sharing, saved }: { sharing: SharingState; saved: Home[] }) {
  const [name, setName] = useState('')
  const [busy, setBusy] = useState(false)
  const start = async (event: FormEvent) => {
    event.preventDefault()
    setBusy(true)
    await sharing.change(() => api.share(name.trim(), saved.slice(0, 30).map((h) => h.id)))
    setBusy(false)
  }
  return (
    <form className="block" onSubmit={(event) => void start(event)}>
      <h3>Decide with someone</h3>
      <p>
        Start a list and send a link to the person you’re looking with. You each vote on every home and leave comments, and you see each
        other’s vote on a home once you’ve both voted. They won’t see your chats, income or priorities.
      </p>
      <NameField value={name} onChange={setName} />
      <p className="quiet">{saved.length ? `It starts with your ${plural(saved.length, 'saved home')}.` : 'It starts empty. You can add any home from its page.'}</p>
      <p className="chips"><button className="primary" disabled={busy || !name.trim()}>Start a shared list</button></p>
    </form>
  )
}

function Join({ invite, sharing, onDone }: { invite: string; sharing: SharingState; onDone: () => void }) {
  const [from, setFrom] = useState<{ from: string; homes: number } | null>(null)
  const [problem, setProblem] = useState('')
  const [name, setName] = useState('')
  useEffect(() => {
    let current = true
    api.invitation(invite).then((found) => current && setFrom(found), (error: Error) => current && setProblem(error.message))
    return () => {
      current = false
    }
  }, [invite])
  const join = async (event: FormEvent) => {
    event.preventDefault()
    if (await sharing.change(() => api.join(invite, name.trim()))) onDone()
  }
  if (problem)
    return (
      <div className="block">
        <p role="alert">{problem}</p>
        <p className="chips"><button onClick={onDone}>Continue without it</button></p>
      </div>
    )
  if (!from) return <p className="quiet">Opening the invite…</p>
  return (
    <form className="block" onSubmit={(event) => void join(event)}>
      <h3>{from.from} wants to choose a home with you</h3>
      <p>
        {plural(from.homes, 'home')} on the list so far. You both vote and comment. {from.from} will see your name, votes and comments, and
        nothing else. You’ll come back to this list from this browser, so open the link on the device you’ll keep using.
      </p>
      <NameField value={name} onChange={setName} />
      <p className="chips">
        <button className="primary" disabled={!name.trim()}>Join the list</button>
        <button type="button" onClick={onDone}>Not now</button>
      </p>
    </form>
  )
}

function List({ list, sharing, saved }: { list: SharedList; sharing: SharingState; saved: Home[] }) {
  const { ask } = useShared()
  const [leaving, setLeaving] = useState<'me' | 'them' | null>(null)
  const { change } = sharing
  const known = new Set(list.homes.map((h) => h.home.id))
  const missing = saved.filter((h) => !known.has(h.id))
  const addSaved = async () => {
    for (const home of missing) if (!(await change(() => api.listHome(home.id, true)))) return
  }
  const leave = () => {
    void change(leaving === 'them' ? api.removePartner : api.leaveList)
    setLeaving(null)
  }
  return (
    <>
      {!list.partner && <Invite until={list.invited_until} />}
      {(list.partner || !list.homes.length) && <p className="standing" aria-live="polite">{list.summary}</p>}
      <p className="chips">
        {list.partner && list.homes.some((h) => h.mine) && <button onClick={() => ask('Where do we disagree on the shared list?')}>Ask where we disagree</button>}
        {list.homes.some((h) => h.state === 'both') && <button onClick={() => ask('Plan a tour of the homes we both want')}>Tour the homes we both want</button>}
        {list.homes.filter((h) => h.state === 'both').length > 1 && <button onClick={() => ask('Make a report on the homes we both want')}>Report on the homes we both want</button>}
        {missing.length > 0 && <button onClick={() => void addSaved()}>Add {plural(missing.length, 'saved home')}</button>}
      </p>
      <ul className="shared-homes">
        {list.homes.map((h, i) => (
          <Fragment key={h.home.id}>
            {h.state !== list.homes[i - 1]?.state && <li className="group"><h3>{heading(h.state, list.partner)}</h3></li>}
            <Row row={h} partner={list.partner} change={change} />
          </Fragment>
        ))}
      </ul>
      <Notes notes={list.notes} />
      <p>
        {leaving ? (
          <span className="sure">
            {leaving === 'me' ? 'Leave this list? Your votes and comments on it are deleted.' : `Take ${list.partner} off this list? Their votes and comments are deleted.`}{' '}
            <button className="link danger" onClick={leave}>{leaving === 'me' ? 'Leave' : 'Take off'}</button>{' '}
            <button className="link" onClick={() => setLeaving(null)}>Cancel</button>
          </span>
        ) : (
          <span className="chips">
            <button className="link" onClick={() => setLeaving('me')}>Leave this list</button>
            {list.partner && list.started_it && <button className="link" onClick={() => setLeaving('them')}>Take {list.partner} off this list</button>}
          </span>
        )}
      </p>
    </>
  )
}

function Invite({ until }: { until: string | null }) {
  const [link, setLink] = useState('')
  const [copied, setCopied] = useState(false)
  const [problem, setProblem] = useState('')
  const make = async () => {
    try {
      const { invite } = await api.invite()
      setLink(`${location.origin}${location.pathname}#join=${invite}`)
      setCopied(false)
      setProblem('')
    } catch (error) {
      setProblem((error as Error).message)
    }
  }
  const copy = () => navigator.clipboard.writeText(link).then(() => setCopied(true), () => setProblem('The browser didn’t allow copying. Select the link instead.'))
  return (
    <section className="block">
      <h3>Invite one person</h3>
      <p>The link lets one person in, once, within a week. Send it only to the person you’re looking with.</p>
      {link ? (
        <p className="invite">
          <input readOnly value={link} aria-label="Invite link" onFocus={(e) => e.target.select()} />
          <button className="primary" onClick={() => void copy()}>{copied ? 'Copied' : 'Copy link'}</button>
        </p>
      ) : (
        <>
          {until && <p className="quiet">You made a link that works until {day(until)}. A new one replaces it.</p>}
          <p className="chips"><button className="primary" onClick={() => void make()}>{until ? 'Make a new link' : 'Make a link'}</button></p>
        </>
      )}
      {LOCAL && <p className="quiet">Porchlight is running on this computer only, so the link won’t open anywhere else. Try it in another browser or a private window.</p>}
      {problem && <p className="hint" role="alert">{problem}</p>}
    </section>
  )
}

const CHOICES: VoteChoice[] = ['yes', 'maybe', 'no']

function Row({ row, partner, change }: { row: SharedHome; partner: string | null; change: SharingState['change'] }) {
  const { open, hover } = useShared()
  const { home } = row
  const [sure, setSure] = useState(false)
  const takeOff = () => void change(() => api.listHome(home.id, false))
  return (
    <li className="shared-home" onMouseEnter={() => hover(home.id)} onMouseLeave={() => hover(null)}>
      <HomeArt home={home} />
      <div>
        <p className="rank-top">
          <button className="link" onClick={() => open(home.id)}>{home.address}</button>
          <strong>{dollars(row.monthly)} <small>a month</small></strong>
        </p>
        <p className="quiet">{home.area} · {home.price_text} · {facts(home)}{row.added_by && ` · added by ${row.added_by}`}</p>
        <div className="voting">
          <div className="tabs" role="group" aria-label={`Your vote on ${home.address}`}>
            {CHOICES.map((choice) => (
              <button key={choice} aria-pressed={row.mine === choice} onClick={() => void change(() => api.vote(home.id, row.mine === choice ? null : choice))}>
                {capital(choice)}
              </button>
            ))}
          </div>
          {partner && (row.theirs ? <Ballot who={partner} vote={row.theirs} />
            : <span className="quiet">{row.they_voted ? `${partner} has voted. Vote to see it.` : `${partner} hasn’t voted yet.`}</span>)}
        </div>
        {row.gap && <p className="tip">{row.gap}</p>}
        <Comments home={home} comments={row.comments} change={change} />
        {row.may_remove && (sure ? (
          <span className="sure">
            Its votes and comments are deleted for both of you.{' '}
            <button className="link danger" onClick={takeOff}>Take it off</button>{' '}
            <button className="link" onClick={() => setSure(false)}>Keep it</button>
          </span>
        ) : (
          <button className="link" aria-label={`Take ${home.address} off the list`} onClick={row.they_voted || row.comments.length ? () => setSure(true) : takeOff}>
            Take off the list
          </button>
        ))}
      </div>
    </li>
  )
}

function Comments({ home, comments, change }: { home: Home; comments: ListComment[]; change: SharingState['change'] }) {
  const [text, setText] = useState('')
  const [busy, setBusy] = useState(false)
  const send = async (event: FormEvent) => {
    event.preventDefault()
    if (!text.trim() || busy) return
    setBusy(true)
    if (await change(() => api.comment(home.id, text.trim()))) setText('')
    setBusy(false)
  }
  return (
    <>
      {comments.length > 0 && (
        <ul className="comments">
          {comments.map((c) => (
            <li key={c.id}>
              <p><strong>{capital(c.by)}</strong> <span className="quiet">{moment(c.created)}</span>
                {c.mine && <button className="link" aria-label={`Delete your comment: ${c.text}`} onClick={() => void change(() => api.deleteComment(c.id))}>Delete</button>}
              </p>
              <p className="words">{c.text}</p>
            </li>
          ))}
        </ul>
      )}
      <form className="comment" onSubmit={(event) => void send(event)}>
        <input value={text} maxLength={500} aria-label={`Comment on ${home.address}`} placeholder="Add a comment" onChange={(e) => setText(e.target.value)} />
        {text.trim() && <button disabled={busy}>Post</button>}
      </form>
    </>
  )
}
