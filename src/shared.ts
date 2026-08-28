import { createContext, useContext } from 'react'
import type { Home, Profile } from './types'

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
}

export const SharedContext = createContext<Shared | null>(null)

export function useShared(): Shared {
  const shared = useContext(SharedContext)
  if (!shared) throw new Error('useShared needs a SharedContext')
  return shared
}
