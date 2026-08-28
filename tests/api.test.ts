import { expect, test } from 'vitest'
import { events, query, type ChatEvent } from '../src/api'

async function* pieces(text: string, size: number) {
  for (let i = 0; i < text.length; i += size) yield text.slice(i, i + size)
}

const STREAM =
  'event: status\ndata: {"text": "Thinking"}\n\n' +
  'event: block\ndata: {"type": "empty", "title": "x", "ideas": []}\n\n' +
  'event: answer\ndata: {"id": 1, "text": "Line one\\n\\nLine two", "blocks": [], "sources": [], "follow_ups": []}\n\n'

test.each([1, 7, 64, 10_000])('events survive being cut every %i characters', async (size) => {
  const seen: ChatEvent[] = []
  for await (const event of events(pieces(STREAM, size))) seen.push(event)
  expect(seen.map((e) => e.event)).toEqual(['status', 'block', 'answer'])
  expect(seen[2]!.data).toMatchObject({ text: 'Line one\n\nLine two' })
})

test('filters become repeated parameters', () => {
  const text = query({ deal: 'sale', price_max: 500000, areas: ['Hyde Park', 'Mueller'], features: [], kinds: ['condo'], sort: 'newest' }, 24)
  expect(text).toBe('deal=sale&sort=newest&limit=24&price_max=500000&area=Hyde+Park&area=Mueller&kind=condo')
})
