import { useEffect, useRef, useState } from 'react'
import { api } from './api'
import { capital } from './format'
import type { Partner, Place, Profile } from './types'

interface Props {
  profile: Profile
  features: string[]
  onSave: (profile: Profile) => void
  onForget: () => void
  onClose: () => void
}

const MAX_PLACES = 5
const NOBODY: Partner = { name: 'My partner', places: [], hour_value: null, wishes: [] }

export function Priorities({ profile, features, onSave, onForget, onClose }: Props) {
  const dialog = useRef<HTMLDialogElement>(null)
  const [draft, setDraft] = useState(profile)
  const [adding, setAdding] = useState({ name: '', where: '', trips: 5 })
  const [problem, setProblem] = useState('')
  const [who, setWho] = useState<'you' | 'partner'>('you')
  const [sure, setSure] = useState(false)

  useEffect(() => dialog.current?.showModal(), [])

  const change = (part: Partial<Profile>) => setDraft((old) => ({ ...old, ...part }))
  // Places, wishes and the value of time belong to one person. Money is shared.
  const person = who === 'partner' ? draft.partner! : draft
  const withOwn = (old: Profile, part: Partial<Partner>): Profile =>
    who === 'partner' ? { ...old, partner: { ...old.partner!, ...part } } : { ...old, ...part }
  const changeOwn = (part: Partial<Partner>) => setDraft((old) => withOwn(old, part))

  async function switchTo(next: 'you' | 'partner') {
    if (next === who || !(await withPlace())) return
    if (next === 'partner' && !draft.partner) change({ partner: NOBODY })
    setWho(next)
  }

  async function withPlace(): Promise<Profile | null> {
    if (!adding.where.trim()) return draft
    try {
      const spot = await api.place(adding.where)
      const place: Place = {
        name: adding.name.trim() || spot.name, where: spot.name, lat: spot.lat, lon: spot.lon, trips: adding.trips,
      }
      const places = [...person.places.filter((p) => p.name.toLowerCase() !== place.name.toLowerCase()), place]
      const next = withOwn(draft, { places })
      setDraft(next)
      setAdding({ name: '', where: '', trips: 5 })
      setProblem('')
      return next
    } catch (error) {
      setProblem((error as Error).message)
      return null
    }
  }

  async function save(event: React.FormEvent) {
    event.preventDefault()
    const next = await withPlace()
    if (!next) return
    try {
      onSave(await api.setProfile(next))
      onClose()
    } catch (error) {
      setProblem((error as Error).message)
    }
  }

  const amount = (key: 'down_payment' | 'monthly_limit', label: string) => (
    <label>
      {label}
      <input type="number" min={0} inputMode="numeric" value={draft[key] ?? ''}
        onChange={(event) => change({ [key]: event.target.value === '' ? null : Number(event.target.value) })} />
    </label>
  )

  return (
    <dialog ref={dialog} onClose={onClose} aria-labelledby="priorities-title">
      <form onSubmit={save}>
        <h2 id="priorities-title">Your priorities</h2>
        <p className="quiet">Rankings use these. They stay with the agent you’re connected to, and you can delete them.</p>
        <div className="tabs" role="group" aria-label="Whose priorities">
          <button type="button" aria-pressed={who === 'you'} onClick={() => void switchTo('you')}>You</button>
          <button type="button" aria-pressed={who === 'partner'} onClick={() => void switchTo('partner')}>
            {draft.partner ? draft.partner.name : 'Add a partner'}
          </button>
        </div>
        {who === 'partner' && (
          <div className="add-place">
            <label>Their name<input value={person === draft ? '' : draft.partner!.name} maxLength={40} required onChange={(e) => changeOwn({ name: e.target.value })} /></label>
            <span />
            <button type="button" onClick={() => { setWho('you'); change({ partner: null }) }}>Remove</button>
          </div>
        )}
        <h3>{who === 'you' ? 'Where you go most weeks' : 'Where they go most weeks'}</h3>
        <ul className="places">
          {person.places.map((p) => (
            <li key={p.name}>
              <span><strong>{p.name}</strong> {p.where !== p.name && <span className="quiet">{p.where}</span>}</span>
              <label>
                <input type="number" min={0} max={21} step={0.5} value={p.trips} aria-label={`Trips a week to ${p.name}`}
                  onChange={(event) => changeOwn({ places: person.places.map((q) => (q === p ? { ...p, trips: Number(event.target.value) } : q)) })} />
                a week
              </label>
              <button type="button" className="link" onClick={() => changeOwn({ places: person.places.filter((q) => q !== p) })}>Remove</button>
            </li>
          ))}
        </ul>
        {person.places.length < MAX_PLACES && (
          <div className="add-place">
            <label>Name<input value={adding.name} maxLength={60} placeholder="Work" onChange={(e) => setAdding({ ...adding, name: e.target.value })} /></label>
            <label>Landmark or neighborhood<input value={adding.where} maxLength={120} placeholder="Texas Capitol" onChange={(e) => setAdding({ ...adding, where: e.target.value })} /></label>
            <button type="button" onClick={() => void withPlace()} disabled={!adding.where.trim()}>Add</button>
          </div>
        )}
        {problem && <p className="hint" role="alert">{problem}</p>}
        <div className="amounts">
          <label>
            An hour of travel is worth ($)
            <input type="number" min={0} max={300} inputMode="numeric" value={person.hour_value ?? ''} placeholder="20, or learned"
              onChange={(event) => changeOwn({ hour_value: event.target.value === '' ? null : Number(event.target.value) })} />
          </label>
          {amount('monthly_limit', 'Most to spend a month ($)')}
          {amount('down_payment', 'Down payment ($)')}
        </div>
        <fieldset>
          <legend>Nice to have</legend>
          {features.map((f) => (
            <label key={f} className="tick">
              <input type="checkbox" checked={person.wishes.includes(f)}
                disabled={!person.wishes.includes(f) && person.wishes.length >= 10}
                onChange={(event) => changeOwn({ wishes: event.target.checked ? [...person.wishes, f] : person.wishes.filter((w) => w !== f) })} />
              {capital(f)}
            </label>
          ))}
        </fieldset>
        <footer>
          {sure ? (
            <span className="sure">
              Delete chats, saved homes and priorities? <button type="button" className="link danger" onClick={onForget}>Delete everything</button>{' '}
              <button type="button" className="link" onClick={() => setSure(false)}>Keep them</button>
            </span>
          ) : (
            <button type="button" className="link" onClick={() => setSure(true)}>Delete my data</button>
          )}
          <button type="button" onClick={onClose}>Cancel</button>
          <button className="primary">Save</button>
        </footer>
      </form>
    </dialog>
  )
}
