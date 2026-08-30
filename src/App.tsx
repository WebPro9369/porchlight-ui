import { useCallback, useEffect, useMemo, useState } from 'react'
import { api } from './api'
import { Browse, NO_FILTERS } from './Browse'
import { Chat, Composer, notice } from './Chat'
import { HomeCard } from './HomeCard'
import { HomePanel } from './HomePanel'
import { mapData, MapView, type MapData } from './MapView'
import { Priorities } from './Priorities'
import { Taste } from './Taste'
import { SharedContext, type Shared } from './shared'
import type { Filters, Home, Options, Page, Profile, TourBlock } from './types'
import { useChat } from './useChat'

type View = 'chat' | 'browse' | 'saved' | 'taste'
const EMPTY_MAP: MapData = { homes: [], places: [], paths: [] }

export function App() {
  const [view, setView] = useState<View>('chat')
  const [options, setOptions] = useState<Options | null>(null)
  const [profile, setProfile] = useState<Profile | null>(null)
  const [savedHomes, setSavedHomes] = useState<Home[]>([])
  const [filters, setFilters] = useState<Filters>(NO_FILTERS)
  const [browsed, setBrowsed] = useState<Home[]>([])
  const [openHome, setOpenHome] = useState<string | null>(null)
  const [openAddress, setOpenAddress] = useState<string | null>(null)
  const [hovered, setHovered] = useState<string | null>(null)
  const [editing, setEditing] = useState(false)
  const [menu, setMenu] = useState(false)
  const [mapShown, setMapShown] = useState(false)
  const [tour, setTour] = useState<{ first: TourBlock; now: TourBlock } | null>(null)

  const reload = useCallback(async () => {
    const [nextProfile, nextSaved] = await Promise.all([api.profile(), api.saved()])
    setProfile(nextProfile)
    setSavedHomes(nextSaved)
  }, [])
  const talk = useChat(useCallback(() => void reload().catch(() => {}), [reload]))
  const { setProblem } = talk

  useEffect(() => {
    Promise.all([api.options().then(setOptions), reload()]).catch((error: Error) => setProblem(error.message))
  }, [reload, setProblem])

  useEffect(() => {
    setOpenAddress(null)
    if (!openHome) return
    let current = true
    api.home(openHome).then((d) => current && setOpenAddress(d.home.address), () => {})
    return () => {
      current = false
    }
  }, [openHome])

  const ask = useCallback(
    (text: string) => {
      const page: Page = openHome
        ? { kind: 'home', home: openHome }
        : view === 'browse' ? { kind: 'search', filters } : { kind: view === 'saved' ? 'saved' : 'chat' }
      setView('chat')
      setMapShown(false)
      void talk.ask(text, page)
    },
    [filters, openHome, talk, view],
  )

  const toggleSaved = useCallback(
    async (home: Home) => {
      const on = !savedHomes.some((h) => h.id === home.id)
      setSavedHomes((old) => (on ? [...old, home] : old.filter((h) => h.id !== home.id)))
      try {
        await api.setSaved(home.id, on)
      } catch (error) {
        setProblem((error as Error).message)
        await reload().catch(() => {})
      }
    },
    [reload, savedHomes, setProblem],
  )

  const shared: Shared = useMemo(
    () => ({
      profile, saved: new Set(savedHomes.map((h) => h.id)), openHome, hovered,
      open: setOpenHome, hover: setHovered, toggleSaved: (home) => void toggleSaved(home), ask, editProfile: () => setEditing(true),
      showTour: (first, now) => setTour({ first, now }),
    }),
    [ask, hovered, openHome, profile, savedHomes, toggleSaved],
  )

  const chatMap = useMemo(
    () => mapData([...talk.messages.flatMap((m) => m.blocks), ...(talk.pending?.blocks ?? [])].map((b) => (b === tour?.first ? tour.now : b))) ?? EMPTY_MAP,
    [talk.messages, talk.pending?.blocks, tour],
  )
  const map = useMemo(
    () => (view === 'chat' ? chatMap : { ...EMPTY_MAP, homes: view === 'browse' ? browsed : savedHomes }),
    [browsed, chatMap, savedHomes, view],
  )
  const go = (next: View) => {
    setView(next)
    setMenu(false)
  }

  return (
    <SharedContext value={shared}>
      <div className={`app ${openHome ? 'with-home' : ''} ${mapShown ? 'map-shown' : ''}`}>
        <header className="bar">
          <button onClick={() => setMenu(!menu)} aria-expanded={menu}>Menu</button>
          <strong className="brand">Porchlight</strong>
          <button onClick={() => setMapShown(!mapShown)} aria-pressed={mapShown}>{mapShown ? 'List' : 'Map'}</button>
        </header>
        <nav className={`rail ${menu ? 'shown' : ''}`} aria-label="Main">
          <p className="brand"><img src={`${import.meta.env.BASE_URL}icon.svg`} alt="" />Porchlight</p>
          <button className="primary" onClick={() => { void talk.open(null); go('chat') }}>New chat</button>
          <ul className="places-nav">
            <li><button aria-current={view === 'browse'} onClick={() => go('browse')}>Browse homes</button></li>
            <li><button aria-current={view === 'saved'} onClick={() => go('saved')}>Saved homes <span>{savedHomes.length || ''}</span></button></li>
            <li><button aria-current={view === 'taste'} onClick={() => go('taste')}>What you value</button></li>
            <li><button onClick={() => { setEditing(true); setMenu(false) }} disabled={!profile}>Your priorities</button></li>
          </ul>
          {talk.chats.length > 0 && <h2>Chats</h2>}
          <ul className="chats">
            {talk.chats.map((c) => (
              <li key={c.id}>
                <button aria-current={view === 'chat' && c.id === talk.chat} onClick={() => { void talk.open(c.id); go('chat') }}>{c.title}</button>
                <button className="remove" aria-label={`Delete chat: ${c.title}`} onClick={() => void talk.remove(c.id)}>×</button>
              </li>
            ))}
          </ul>
        </nav>
        <main>
          {view === 'chat' && <Chat chat={talk.chat} messages={talk.messages} pending={talk.pending} problem={talk.problem} onAsk={ask} />}
          {view === 'browse' && <Browse options={options} filters={filters} onFilters={setFilters} onHomes={setBrowsed} />}
          {view === 'taste' && <Taste hasPlaces={!!profile?.places.length} onPlaces={() => setEditing(true)} />}
          {view === 'saved' && (
            <div className="page">
              <header className="page-head"><h2>Saved homes</h2></header>
              {savedHomes.length === 0 && <p className="hint">Nothing saved yet. Use the bookmark on any home to keep it here.</p>}
              {savedHomes.length > 1 && (
                <p className="chips">
                  <button onClick={() => ask('Which of my saved homes is best for me?')}>Which of these is best for me?</button>
                  <button onClick={() => ask('Plan a tour of my saved homes')}>Plan a tour of these</button>
                </p>
              )}
              <div className="cards wide">{savedHomes.map((h) => <HomeCard key={h.id} home={h} />)}</div>
            </div>
          )}
          <Composer note={notice(options?.about)} busy={!!talk.pending} about={openAddress} onClearAbout={() => setOpenHome(null)} onAsk={ask} onStop={talk.stop} />
        </main>
        <aside aria-label="Map and home">
          <MapView data={map} />
          {openHome && <HomePanel id={openHome} />}
        </aside>
        {editing && profile && (
          <Priorities profile={profile} features={options?.features ?? []} onSave={setProfile} onClose={() => setEditing(false)}
            onForget={() => void api.forgetMe().then(() => location.reload(), (error: Error) => setProblem(error.message))} />
        )}
      </div>
    </SharedContext>
  )
}
