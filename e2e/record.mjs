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
}

const only = process.argv[3]
const { key } = await (await fetch(`${base}/v1/visitors`, { method: 'POST' })).json()
const headers = { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' }
const get = async (path) => (await fetch(base + path, { headers })).json()
const save = (name, data) => writeFile(new URL(`recorded/${name}`, import.meta.url), typeof data === 'string' ? data : JSON.stringify(data))

for (const [name, messages] of Object.entries(CHATS)) {
  if (only && only !== name) continue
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
await fetch(`${base}/v1/visitors/me`, { method: 'DELETE', headers })
