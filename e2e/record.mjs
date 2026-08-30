// Records real answers from a running agent, so the browser tests can replay them without a model.
// Usage: node e2e/record.mjs [http://127.0.0.1:8100] [chat to record, or all of them and the pages]
import { writeFile } from 'node:fs/promises'

const base = process.argv[2] ?? 'http://127.0.0.1:8100'
const CHATS = {
  ranking: ['I work at the Texas Capitol. Which 3-bed home under $650,000 is best for me? Also tell me today’s mortgage rates.'],
  together: ['I work downtown and my partner Sam works at Dell in Round Rock. Which 3-bed home under $650,000 suits us both?'],
  horizon: ['Is it better to rent or buy PL-110?'],
  tour: ['I work at the Texas Capitol. Which 3-bed home under $650,000 is best for me?', 'Plan a tour of these, leaving from the Texas Capitol at 9:30 am'],
  offer: ['I work at the Texas Capitol. Which 3-bed home under $650,000 is best for me?', 'What’s the most I should pay for the first one?'],
  report: ['I work at the Texas Capitol. Which 3-bed home under $650,000 is best for me?', 'Put my saved homes on one page I can print'],
  shortlist: ['Where do we disagree on the shared list?'],
}
// [the person asking, their partner]
const VOTES = { 'PL-101': ['yes', 'yes'], 'PL-104': ['yes', 'no'], 'PL-110': ['maybe', 'yes'], 'PL-102': [null, 'yes'], 'PL-120': [null, null], 'PL-108': ['no', 'no'] }

const only = process.argv[3]
const { key } = await (await fetch(`${base}/v1/visitors`, { method: 'POST' })).json()
const headers = { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' }
const get = async (path) => (await fetch(base + path, { headers })).json()
const save = (name, data) => writeFile(new URL(`recorded/${name}`, import.meta.url), typeof data === 'string' ? data : JSON.stringify(data))

/** A second visitor joins a list, and both vote and comment. */
async function shareList() {
  const call = async (who, method, path, body) => {
    const reply = await fetch(`${base}/v1${path}`, { method, headers: { ...headers, Authorization: `Bearer ${who}` }, body: body && JSON.stringify(body) })
    if (!reply.ok) throw new Error(`${method} ${path}: ${await reply.text()}`)
    return reply.status === 204 ? null : reply.json()
  }
  const partner = (await call(key, 'POST', '/visitors')).key
  await call(key, 'POST', '/shared', { name: 'Alex', homes: Object.keys(VOTES) })
  const { invite } = await call(key, 'POST', '/shared/invite')
  await call(partner, 'POST', '/shared/join', { invite, name: 'Sam' })
  for (const [home, votes] of Object.entries(VOTES))
    for (const [i, vote] of votes.entries()) if (vote) await call([key, partner][i], 'PUT', `/shared/homes/${home}/vote`, { vote })
  await call(partner, 'POST', '/shared/homes/PL-104/comments', { text: 'I like the street, but where would the bikes go?' })
  await call(key, 'POST', '/shared/homes/PL-104/comments', { text: 'There might be room by the side door. Let’s look on Saturday.' })
  await save('shared.json', await get('/v1/shared'))
  return () => call(partner, 'DELETE', '/visitors/me')
}
const forgetPartner = !only || only === 'shortlist' ? await shareList() : null

for (const [name, messages] of Object.entries(CHATS)) {
  if (only && only !== name) continue
  if (name === 'report') for (const home of ['PL-101', 'PL-104', 'PL-110', 'PL-120', 'PL-102']) await fetch(`${base}/v1/saved/${home}`, { method: 'PUT', headers })
  const { id } = await (await fetch(`${base}/v1/chats`, { method: 'POST', headers })).json()
  for (const text of messages) {
    const reply = await fetch(`${base}/v1/chats/${id}/messages`, { method: 'POST', headers, body: JSON.stringify({ text, page: { kind: 'chat' } }) })
    const stream = await reply.text()
    await save(`${name}.txt`, stream)
    const answer = JSON.parse(stream.split('event: answer\ndata: ')[1].split('\n\n')[0])
    await save(`${name}-trace.json`, await get(`/v1/chats/${id}/messages/${answer.id}/trace`))
    console.log(`${name}: ${answer.text}`)
  }
}
if (!only) {
  await save('options.json', await get('/v1/options'))
  await save('homes.json', await get('/v1/homes?deal=sale&limit=24'))
  await save('home.json', await get('/v1/homes/PL-110'))
  await save('question.json', await get('/v1/learning/question'))
  await save('profile.json', await get('/v1/profile'))
}
await forgetPartner?.()
await fetch(`${base}/v1/visitors/me`, { method: 'DELETE', headers })
