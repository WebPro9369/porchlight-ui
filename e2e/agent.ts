import { readFileSync } from 'node:fs'
import type { Page, Route } from '@playwright/test'

const read = (name: string) => readFileSync(new URL(`recorded/${name}`, import.meta.url), 'utf8')

export interface Sent {
  method: string
  path: string
  body: Record<string, unknown> | null
}

/** Stands in for the agent, with its real recorded answers. Returns everything the page sent. */
export async function fakeAgent(page: Page, chat: 'ranking' | 'together' | 'horizon' | 'offer' | 'tour' = 'ranking', tiles = false, limited = false): Promise<Sent[]> {
  const sent: Sent[] = []
  const homes = JSON.parse(read('homes.json'))
  const stream = read(`${chat}.txt`)
  const ranking = JSON.parse(read('ranking.txt').split('event: answer\ndata: ')[1]!.split('\n\n')[0]!).blocks.find((b: { type: string }) => b.type === 'ranking')
  let profile = { ...JSON.parse(read('profile.json')), places: [], wishes: [], partner: null }
  let choices = 0
  const saved = new Set<string>()
  const learning = () => ({
    choices, explained: 0.8, says: [],
    estimates: [{ name: 'hour', value: 42, low: 28, high: 63, sure: choices > 0 }, { name: 'space', value: 25, low: 8, high: 80, sure: false }],
  })

  if (!tiles) await page.route('**/*.tile.openstreetmap.org/**', (route) => route.abort())
  await page.route('http://127.0.0.1:8100/**', async (route: Route) => {
    const request = route.request()
    const url = new URL(request.url())
    const path = url.pathname.replace('/v1', '')
    const method = request.method()
    const body = request.postData() ? request.postDataJSON() : null
    const cors = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': '*', 'Access-Control-Allow-Methods': '*' }
    if (method === 'OPTIONS') return route.fulfill({ status: 204, headers: cors })
    sent.push({ method, path, body })
    const json = (data: unknown, status = 200) => route.fulfill({ status, headers: cors, json: data })
    if (path === '/visitors') return json({ key: 'test' }, 201)
    if (path === '/options') return json({ ...JSON.parse(read('options.json')), ...(limited && { about: { sample_homes: true, model_host: 'Anthropic', keep_days: 7 } }) })
    if (path === '/homes') return json(homes)
    if (path.startsWith('/homes/')) {
      const home = homes.homes.find((h: { id: string }) => h.id === path.slice(7))
      return json({ ...JSON.parse(read('home.json')), ...(home && { home }) })
    }
    if (path === '/profile') return json(method === 'PUT' ? (profile = body) : profile)
    if (path === '/places') return json({ name: 'The Domain', lat: 30.4021, lon: -97.7254 })
    if (path === '/saved') return json({ homes: homes.homes.filter((h: { id: string }) => saved.has(h.id)) })
    if (path.startsWith('/saved/')) {
      if (method === 'PUT') saved.add(path.slice(7))
      else saved.delete(path.slice(7))
      return json({})
    }
    if (path === '/rank') return json({ ...ranking, homes: [...ranking.homes].reverse(), settings: { ...ranking.settings, hour_value: body.hour_value } })
    if (path === '/tour') {
      const tour = JSON.parse(stream.split('event: answer\ndata: ')[1]!.split('\n\n')[0]!).blocks.find((b: { type: string }) => b.type === 'tour')
      const stops = tour.stops.filter((s: { home: { id: string } }) => body.homes.includes(s.home.id))
      return json({ ...tour, stops, begin: body.begin, each: body.each, left_out: [] })
    }
    if (path === '/offer') {
      const offer = JSON.parse(stream.split('event: answer\ndata: ')[1]!.split('\n\n')[0]!).blocks.find((b: { type: string }) => b.type === 'offer')
      return json({ ...offer, price: body.price, credit: body.credit, ahead: -120, basis: 'the homes you named' })
    }
    if (path === '/learning/question') return json(JSON.parse(read('question.json')))
    if (path === '/learning') return json(learning())
    if (path === '/choices') {
      choices = method === 'POST' ? choices + 1 : 0
      return json(learning())
    }
    if (path.endsWith('/trace')) return json(JSON.parse(read(`${chat}-trace.json`)))
    if (path.endsWith('/messages') && limited) return json({ detail: 'This site has given all the answers it can today.' }, 429)
    if (path.endsWith('/messages')) return route.fulfill({ headers: { ...cors, 'Content-Type': 'text/event-stream' }, body: stream })
    if (path === '/chats') return json(method === 'POST' ? { id: 'c1' } : { chats: [{ id: 'c1', title: 'Homes near work', updated: '' }] })
    return json({ detail: `No recording for ${method} ${path}` }, 404)
  })
  return sent
}
