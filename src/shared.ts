import { createContext, useContext } from 'react'
import type { Home, Profile, TourBlock } from './types'

/** What any part of the page may need: which homes are saved, which is open, and how to change that. */
export interface Shared {
  profile: Profile | null
  saved: Set<string>
  openHome: string | null
  hovered: string | null
  open: (id: string | null) => void
  hover: (id: string | null) => void
  toggleSaved: (home: Home) => void
  ask: (text: string) => void
  editProfile: () => void
  /** Homes on the list for two, or null when there is no such list. */
  listed: Set<string> | null
  listHome: (id: string) => void
  openList: () => void
  /** Puts a changed tour on the map in place of the one in the chat. */
  showTour: (first: TourBlock, now: TourBlock) => void
}

export const SharedContext = createContext<Shared | null>(null)

export function useShared(): Shared {
  const shared = useContext(SharedContext)
  if (!shared) throw new Error('useShared needs a SharedContext')
  return shared
}
