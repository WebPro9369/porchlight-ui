import { useCallback, useEffect, useRef, useState } from 'react'
import { api, send } from './api'
import type { Answer, Block, ChatSummary, Message, Page, Step } from './types'

export interface Pending {
  status: string
  blocks: Block[]
  plan: Step[]
}

/** The open chat, the list of chats, and sending messages. */
export function useChat(onAnswer: (answer: Answer) => void) {
  const [chats, setChats] = useState<ChatSummary[]>([])
  const [chat, setChat] = useState<string | null>(null)
  const [messages, setMessages] = useState<Message[]>([])
  const [pending, setPending] = useState<Pending | null>(null)
  const [problem, setProblem] = useState<string | null>(null)
  const running = useRef<AbortController | null>(null)

  const fail = useCallback((error: unknown) => setProblem(error instanceof Error ? error.message : String(error)), [])
  const refresh = useCallback(() => api.chats().then(setChats).catch(fail), [fail])
  useEffect(() => void refresh(), [refresh])

  const stop = useCallback(() => {
    running.current?.abort()
    running.current = null
    setPending(null)
  }, [])

  const open = useCallback(
    async (id: string | null) => {
      stop()
      setProblem(null)
      setChat(id)
      setMessages([])
      if (id) await api.chat(id).then(setMessages).catch(fail)
    },
    [fail, stop],
  )

  const remove = useCallback(
    async (id: string) => {
      if (id === chat) await open(null)
      await api.deleteChat(id).catch(fail)
      await refresh()
    },
    [chat, fail, open, refresh],
  )

  const ask = useCallback(
    async (text: string, page: Page) => {
      if (running.current) return
      const control = new AbortController()
      running.current = control
      const mine = () => running.current === control
      setProblem(null)
      setMessages((old) => [...old, { id: `sent-${Date.now()}`, role: 'user', text, blocks: [], sources: [], follow_ups: [], plan: [] }])
      setPending({ status: 'Thinking', blocks: [], plan: [] })
      try {
        const id = chat ?? (await api.newChat())
        if (!mine()) return
        setChat(id)
        for await (const { event, data } of send(id, text, page, control.signal)) {
          if (!mine()) return
          if (event === 'status') setPending((p) => p && { ...p, status: data.text })
          else if (event === 'plan') setPending((p) => p && { ...p, plan: data.steps })
          else if (event === 'block') setPending((p) => p && { ...p, blocks: [...p.blocks, data] })
          else if (event === 'error') setProblem(data.text)
          else {
            setMessages((old) => [...old, { ...data, role: 'assistant' }])
            onAnswer(data)
          }
        }
      } catch (error) {
        if (mine()) fail(error)
      } finally {
        if (mine()) {
          running.current = null
          setPending(null)
        }
        void refresh()
      }
    },
    [chat, fail, onAnswer, refresh],
  )

  return { chats, chat, messages, pending, problem, setProblem, ask, stop, open, remove }
}
