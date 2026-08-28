# Porchlight UI

The web client for [porchlight-agent](https://github.com/WebPro9369/porchlight-agent), a home-shopping assistant that ranks
homes by what they cost you in money and in time.

The homes are made up. The map, mortgage rates and area figures around Austin, Texas are real.

## Quick start

Start the agent first, following its README, so it listens on http://127.0.0.1:8100. Then, with Node 22 or later:

```bash
git clone https://github.com/WebPro9369/porchlight-ui && cd porchlight-ui
npm install
npm run dev
```

Open http://localhost:5180. To use an agent somewhere else, set `VITE_AGENT_URL` and add this site to the agent's
`PORCHLIGHT_ORIGINS`.

## What's in it

- **Chat** that shows each result as a card while the answer is still being checked, and can be stopped.
- **A ranking you can turn.** Dials for what an hour is worth, trips a week and the down payment rerank the homes at once,
  without waiting for the model.
- **One bar per home**, split into money, your time and missing wishes, so you can see why it ranks where it does.
- **A map** that follows the conversation, and a listing panel. With a listing open, "this one" means that home.
- **Browse, saved homes and priorities**, all shared with the chat.
- Light and dark themes, and layouts for phones and tablets.

## How it's built

React, TypeScript and Vite, with Leaflet for the map and plain CSS.

| File | Job |
|---|---|
| `src/api.ts` | Everything that talks to the agent, including the event stream |
| `src/types.ts` | The shapes the agent sends |
| `src/useChat.ts` | The open chat and sending messages |
| `src/blocks/` | One view for each kind of result |
| `src/App.tsx` | The page, and what is shared between its parts |

The agent decides what is true; this decides how it looks. No cost or ranking is computed here.

```bash
npm run lint
npm test
npm run build
```

## License

The code is [MIT](LICENSE). Map data is © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright). The map uses
OpenStreetMap's public tile server, which is fine for trying this out. Use your own tile provider for anything busier.
