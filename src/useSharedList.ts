import { useCallback, useEffect, useRef, useState } from 'react'
import { api } from './api'
import type { SharedList } from './types'

const EVERY = 10_000

export interface SharingState {
  list: SharedList | null
  ready: boolean
  problem: string
  /** Runs a change and shows the list it returns. Resolves to whether it worked. */
  change: (action: () => Promise<SharedList | null>) => Promise<boolean>
}

/** The list for two. While its page is open and visible it is read again every few seconds, so the other person's votes turn up. */
export function useSharedList(watching: boolean): SharingState {
  const [list, setList] = useState<SharedList | null>(null)
  const [ready, setReady] = useState(false)
  const [problem, setProblem] = useState('')
  const changes = useRef(0) // A read that began before a change holds old news.

  const load = useCallback(async () => {
    const before = changes.current
    try {
      const next = await api.shared()
      if (before !== changes.current) return
      setList(next)
      setReady(true)
    } catch (error) {
      if (before === changes.current) setProblem((error as Error).message)
    }
  }, [])
  useEffect(() => void load(), [load])

  useEffect(() => {
    if (!watching) return
    const look = () => void (document.visibilityState === 'visible' && load())
    look()
    const timer = setInterval(look, EVERY)
    document.addEventListener('visibilitychange', look)
    return () => {
      clearInterval(timer)
      document.removeEventListener('visibilitychange', look)
    }
  }, [load, watching])

  const change = useCallback(
    async (action: () => Promise<SharedList | null>) => {
      const mine = ++changes.current
      try {
        const next = await action()
        if (mine === changes.current) setList(next)
        setReady(true)
        setProblem('')
        return true
      } catch (error) {
        await load() // The other person may have changed the list in the meantime.
        setProblem((error as Error).message)
        return false
      }
    },
    [load],
  )

  return { list, ready, problem, change }
}
