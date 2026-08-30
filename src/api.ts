// Everything that talks to the agent. Nothing else in the UI knows about HTTP.

import type { Answer, Block, ChatSummary, Filters, Home, HomeDetails, Learning, Message, OfferBlock, Options, Page, Profile, RankingBlock, ReportBlock, Scored, SharedList, Step, Trace, TourBlock, VoteChoice } from './types'

const BASE: string = import.meta.env.VITE_AGENT_URL ?? 'http://127.0.0.1:8100'
const LOCAL = ['localhost', '127.0.0.1'].includes(new URL(BASE).hostname)
const KEY = 'porchlight.key'

export class ApiError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message)
  }
}

let signingIn: Promise<string> | null = null

async function newKey(): Promise<string> {
  const reply = await reach('/v1/visitors', { method: 'POST' })
  const { key } = (await reply.json()) as { key: string }
  localStorage.setItem(KEY, key)
  return key
}

function visitorKey(): Promise<string> {
  const known = localStorage.getItem(KEY)
  if (known) return Promise.resolve(known)
  signingIn ??= newKey().finally(() => (signingIn = null))
  return signingIn
}

async function reach(path: string, init: RequestInit): Promise<Response> {
  try {
    return await fetch(BASE + path, init)
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') throw error
    throw new ApiError(0, LOCAL ? `Can't reach the agent at ${BASE}. Start it, then try again.` : "Porchlight isn't answering right now. Try again in a minute.")
  }
}

async function call(path: string, method = 'GET', body?: unknown, signal?: AbortSignal): Promise<Response> {
  const attempt = async () =>
    reach(path, {
      method,
      signal,
      headers: {
        Authorization: `Bearer ${await visitorKey()}`,
        ...(body === undefined ? {} : { 'Content-Type': 'application/json' }),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    })
  let reply = await attempt()
  if (reply.status === 401) {
    localStorage.removeItem(KEY)
    reply = await attempt()
  }
  if (!reply.ok) {
    const detail = await reply.json().then((b) => b.detail, () => null)
    throw new ApiError(reply.status, typeof detail === 'string' ? detail : 'That request was not accepted.')
  }
  return reply
}

const read = async <T>(path: string, method?: string, body?: unknown): Promise<T> => (await call(path, method, body)).json()

const list = (path: string, method?: string, body?: unknown) => read<{ list: SharedList | null }>(path, method, body).then((r) => r.list)

export const api = {
  options: () => read<Options>('/v1/options'),
  chats: () => read<{ chats: ChatSummary[] }>('/v1/chats').then((r) => r.chats),
  newChat: () => read<{ id: string }>('/v1/chats', 'POST').then((r) => r.id),
  chat: (id: string) => read<{ messages: Message[] }>(`/v1/chats/${id}`).then((r) => r.messages),
  deleteChat: (id: string) => call(`/v1/chats/${id}`, 'DELETE'),
  home: (id: string) => read<HomeDetails>(`/v1/homes/${id}`),
  homes: (filters: Filters, limit: number) => read<{ total: number; homes: Home[] }>(`/v1/homes?${query(filters, limit)}`),
  saved: () => read<{ homes: Home[] }>('/v1/saved').then((r) => r.homes),
  setSaved: (id: string, on: boolean) => call(`/v1/saved/${id}`, on ? 'PUT' : 'DELETE'),
  profile: () => read<Profile>('/v1/profile'),
  setProfile: (profile: Profile) => read<Profile>('/v1/profile', 'PUT', profile),
  place: (text: string) => read<{ name: string; lat: number; lon: number }>(`/v1/places?q=${encodeURIComponent(text)}`),
  rank: (homes: string[], changes: { hour_value?: number; trips?: number; down_payment?: number }) =>
    read<RankingBlock>('/v1/rank', 'POST', { homes, ...changes }),
  offer: (request: { home: string; against: string[]; price: number; credit: number; rate?: number }) => read<OfferBlock>('/v1/offer', 'POST', request),
  tour: (request: { homes: string[]; start?: string; begin: number; each: number; minutes?: number }) => read<TourBlock>('/v1/tour', 'POST', request),
  report: () => read<ReportBlock>('/v1/report', 'POST', {}),
  reportPdf: (homes: string[], about: string | null) => call('/v1/report.pdf', 'POST', { homes, about }).then((r) => r.blob()),
  learning: () => read<Learning>('/v1/learning'),
  question: (deal: 'sale' | 'rent') => read<{ homes: Scored[] }>(`/v1/learning/question?deal=${deal}`).then((r) => r.homes),
  choose: (chosen: string, over: string) => read<Learning>('/v1/choices', 'POST', { chosen, over }),
  forgetChoices: () => call('/v1/choices', 'DELETE'),
  trace: (chat: string, message: number) => read<Trace>(`/v1/chats/${chat}/messages/${message}/trace`),
  shared: () => list('/v1/shared'),
  share: (name: string, homes: string[]) => list('/v1/shared', 'POST', { name, homes }),
  invite: () => read<{ invite: string; until: string }>('/v1/shared/invite', 'POST'),
  invitation: (invite: string) => read<{ from: string; homes: number }>('/v1/shared/preview', 'POST', { invite }),
  join: (invite: string, name: string) => list('/v1/shared/join', 'POST', { invite, name }),
  leaveList: () => call('/v1/shared/me', 'DELETE').then(() => null),
  removePartner: () => list('/v1/shared/partner', 'DELETE'),
  listHome: (id: string, on: boolean) => list(`/v1/shared/homes/${id}`, on ? 'PUT' : 'DELETE'),
  vote: (id: string, vote: VoteChoice | null) => list(`/v1/shared/homes/${id}/vote`, 'PUT', { vote }),
  comment: (id: string, text: string) => list(`/v1/shared/homes/${id}/comments`, 'POST', { text }),
  deleteComment: (id: number) => list(`/v1/shared/comments/${id}`, 'DELETE'),
  forgetMe: async () => {
    await call('/v1/visitors/me', 'DELETE')
    localStorage.removeItem(KEY)
  },
}

export function query(filters: Filters, limit: number): string {
  const params = new URLSearchParams({ deal: filters.deal, sort: filters.sort, limit: String(limit) })
  if (filters.price_max) params.set('price_max', String(filters.price_max))
  if (filters.beds_min) params.set('beds_min', String(filters.beds_min))
  for (const area of filters.areas) params.append('area', area)
  for (const feature of filters.features) params.append('feature', feature)
  for (const kind of filters.kinds) params.append('kind', kind)
  return params.toString()
}

export type ChatEvent =
  | { event: 'status'; data: { text: string } }
  | { event: 'plan'; data: { steps: Step[] } }
  | { event: 'block'; data: Block }
  | { event: 'answer'; data: Answer }
  | { event: 'error'; data: { text: string } }

/** Splits a stream of server-sent events, wherever the network happened to cut it. */
export async function* events(chunks: AsyncIterable<string>): AsyncGenerator<ChatEvent> {
  let rest = ''
  for await (const chunk of chunks) {
    rest += chunk
    let end: number
    while ((end = rest.indexOf('\n\n')) >= 0) {
      const lines = rest.slice(0, end).split('\n')
      rest = rest.slice(end + 2)
      const event = lines.find((l) => l.startsWith('event: '))?.slice(7)
      const data = lines.filter((l) => l.startsWith('data: ')).map((l) => l.slice(6)).join('\n')
      if (event && data) yield { event, data: JSON.parse(data) } as ChatEvent
    }
  }
}

async function* decode(body: ReadableStream<Uint8Array>): AsyncGenerator<string> {
  const reader = body.getReader()
  const decoder = new TextDecoder()
  try {
    for (;;) {
      const { done, value } = await reader.read()
      if (done) return
      yield decoder.decode(value, { stream: true })
    }
  } finally {
    reader.releaseLock()
  }
}

const pause = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

export async function* send(chat: string, text: string, page: Page, signal: AbortSignal): AsyncGenerator<ChatEvent> {
  // After a stop, the agent may need a moment to let go of the last answer.
  for (let tries = 0; ; tries++) {
    try {
      const reply = await call(`/v1/chats/${chat}/messages`, 'POST', { text, page }, signal)
      yield* events(decode(reply.body!))
      return
    } catch (error) {
      if (!(error instanceof ApiError && error.status === 409) || tries >= 15 || signal.aborted) throw error
      await pause(1500)
    }
  }
}
