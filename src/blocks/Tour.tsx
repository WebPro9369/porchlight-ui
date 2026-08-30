import { useEffect, useRef, useState } from 'react'
import { api } from '../api'
import { dollars, plural } from '../format'
import { useShared } from '../shared'
import type { TourBlock, TourStop } from '../types'
import { Dial, Notes } from './Ranking'

const clock = (minute: number) => `${((Math.floor(minute / 60) + 11) % 12) + 1}:${String(minute % 60).padStart(2, '0')} ${minute % 1440 < 720 ? 'am' : 'pm'}`
const length = (minutes: number) => [minutes >= 60 && `${Math.floor(minutes / 60)} h`, (minutes % 60 || minutes < 60) && `${minutes % 60} min`].filter(Boolean).join(' ')
const field = (minute: number) => `${String(Math.floor(minute / 60)).padStart(2, '0')}:${String(minute % 60).padStart(2, '0')}`

/** A day of visits. Stops can be dropped or added back and the times moved, which plans the route again. Nothing is saved. */
export function Tour({ block: first }: { block: TourBlock }) {
  const { showTour } = useShared()
  const [block, setBlock] = useState(first)
  const start = { homes: first.stops.map((s) => s.home.id), begin: first.begin, each: first.each }
  const [plan, setPlan] = useState(start)
  const [done, setDone] = useState<Set<string>>(new Set())
  const [problem, setProblem] = useState('')
  const [copied, setCopied] = useState(false)
  const changed = useRef(false)

  useEffect(() => {
    if (!changed.current) return
    let current = true
    const wait = setTimeout(() => {
      api.tour({ ...plan, ...(first.start && { start: first.start.name }), ...(first.minutes && { minutes: first.minutes }) }).then(
        (next) => {
          if (!current) return
          setBlock(next)
          showTour(first, next)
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
  }, [plan])

  const change = (next: Partial<typeof start>) => {
    changed.current = true
    setCopied(false)
    setPlan((old) => ({ ...old, ...next }))
  }
  const reset = () => {
    changed.current = false
    setPlan(start)
    setBlock(first)
    showTour(first, first)
  }
  const tick = (key: string) =>
    setDone((old) => {
      const next = new Set(old)
      if (!next.delete(key)) next.add(key)
      return next
    })
  const copy = () => navigator.clipboard.writeText(asText(block)).then(() => setCopied(true), () => setProblem('The browser didn’t allow copying.'))

  const visiting = new Set(block.stops.map((s) => s.home.id))
  const known = [...first.stops.map((s) => ({ home: s.home, why: 'you took it out' })), ...first.left_out]
  const out = known.filter((k) => !visiting.has(k.home.id)).map((k) => block.left_out.find((l) => l.home.id === k.home.id) ?? k)

  return (
    <section className="block tour">
      <header>
        <h3>{block.stops.length === 1 ? 'What to check' : `${plural(block.stops.length, 'home')}, ${clock(block.begin)} to ${clock(block.finish)}`}</h3>
        {(block.stops.length > 1 || block.start) && (
          <p className="quiet">
            {block.start && `From ${block.start.name}. `}{length(block.driving)} of driving
            {block.less_driving > 0 && `, ${length(block.less_driving)} less than in the order they were listed`}.
          </p>
        )}
      </header>
      {first.stops.length > 1 && (
        <div className="dials">
          <label className="dial time"><span>Start</span>
            <input type="time" value={field(plan.begin)} step={300} max="22:00"
              onChange={(e) => { const [h, m] = e.target.value.split(':').map(Number); if (h !== undefined && m !== undefined) change({ begin: h * 60 + m }) }} />
          </label>
          <Dial label="In each home" value={plan.each} show={`${plan.each} min`} min={10} max={90} step={5} onChange={(each) => change({ each })} />
          {changed.current && <button className="link" onClick={reset}>Reset</button>}
        </div>
      )}
      {problem && <p className="hint" role="alert">{problem}</p>}
      <ol className="stops">
        {block.stops.map((stop, i) => (
          <Stop key={stop.home.id} stop={stop} number={i + 1} alone={block.stops.length === 1} done={done} onTick={tick}
            onSkip={block.stops.length > 1 ? () => change({ homes: block.stops.map((s) => s.home.id).filter((id) => id !== stop.home.id) }) : undefined} />
        ))}
      </ol>
      {out.length > 0 && (
        <>
          <h4>Left out</h4>
          <ul className="left-out">
            {out.map((o) => (
              <li key={o.home.id}>
                <span>{o.home.address}: <span className="quiet">{o.why}.</span></span>
                <button className="link" aria-label={`Add ${o.home.address}`} onClick={() => change({ homes: [...block.stops.map((s) => s.home.id), o.home.id] })}>Add</button>
              </li>
            ))}
          </ul>
        </>
      )}
      <p className="chips"><button onClick={() => void copy()}>{copied ? 'Copied' : 'Copy as text'}</button></p>
      <p className="quiet">Nothing is booked. Agree each time with whoever lists the home.</p>
      <Notes notes={block.notes} />
    </section>
  )
}

interface StopProps {
  stop: TourStop
  number: number
  alone: boolean
  done: Set<string>
  onTick: (key: string) => void
  onSkip?: () => void
}

function Stop({ stop, number, alone, done, onTick, onSkip }: StopProps) {
  const { open, hover } = useShared()
  const { home, drive } = stop
  return (
    <li onMouseEnter={() => hover(home.id)} onMouseLeave={() => hover(null)}>
      {drive && <p className="leg quiet">{drive.minutes} min drive, {drive.miles} miles</p>}
      <div className="stop">
        {!alone && <span className="stop-number" aria-hidden="true">{number}</span>}
        <div>
          <p className="rank-top">
            <button className="link" onClick={() => open(home.id)}>{home.address}</button>
            {!alone && <strong>{clock(stop.arrive)}</strong>}
          </p>
          <p className="quiet">{home.area} · {home.price_text} · {dollars(stop.monthly)} a month in all</p>
          {stop.favorite && <p className="lamp">Your best match so far</p>}
          {stop.against && <p className="quiet">{stop.against}</p>}
          <ul className="checks">
            {stop.checks.map((check) => {
              const key = `${home.id} ${check.text}`
              return (
                <li key={key}>
                  <label><input type="checkbox" checked={done.has(key)} onChange={() => onTick(key)} /><span>{check.text}</span></label>
                </li>
              )
            })}
          </ul>
          {onSkip && <button className="link" aria-label={`Leave out ${home.address}`} onClick={onSkip}>Leave this one out</button>}
        </div>
      </div>
    </li>
  )
}

function asText(block: TourBlock): string {
  const lines = block.start ? [`${clock(block.begin)}  Leave ${block.start.name}`, ''] : []
  for (const stop of block.stops) {
    lines.push(`${clock(stop.arrive)}  ${stop.home.address}, ${stop.home.city} ${stop.home.zip} (${stop.home.price_text})`)
    lines.push(...stop.checks.map((c) => `  [ ] ${c.text}`), '')
  }
  return `${lines.join('\n')}Nothing is booked yet.`
}
