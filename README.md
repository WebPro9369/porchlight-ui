# Porchlight UI

The web client for [porchlight-agent](https://github.com/WebPro9369/porchlight-agent), a home-shopping assistant that ranks
homes by what they cost you in money and in time.

![A ranking of homes with dials for the value of an hour, trips and down payment, next to a map](docs/ranking.jpg)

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
- **Homes for two.** Bars show what each person gives up in every home.
- **Your limit on a home:** the most it is worth to you against your best other option, with dials for the price and for money from
  the seller.
- **A day of visits** in the order with the least driving, numbered on the map. Leave homes out, move the start time, tick off what to
  check at each home, or copy the plan as text.
- **A shared list for two.** Send a link, then each of you votes on every home and leaves comments. You see each other's vote on a home
  once you've both voted, and each disagreement comes with what sets that home apart from one the other person wants.
- **A decision report** on your saved homes: the top three side by side, what would change the answer, what to check and when to
  visit. Download it as a one-page PDF.
- **Rent or buy**, year by year, for prices that stay flat, rise slowly or rise steadily.
- **"Which would you rather have?"** Pick between pairs of homes, and see what your choices say your time, space and favorite
  features are worth, with a range.
- **How each answer was made:** the steps, the tools, how long each took, and any draft that was held back.
- **A map** that follows the conversation, and a listing panel. With a listing open, "this one" means that home.
- **Browse, saved homes and priorities**, all shared with the chat.
- Light and dark themes, and layouts for phones and tablets.

| Homes for two | Rent or buy |
|---|---|
| ![Homes ranked for two people, with a bar for each](docs/together.jpg) | ![Total cost of renting and buying over 15 years](docs/horizon.jpg) |
| **Your limit on a home** | **Learning what you value** |
| ![The most a home is worth to one buyer, with its range and dials](docs/offer.jpg) | ![Two homes side by side to choose between](docs/taste.jpg) |

**A day of visits**

![Six homes in visiting order with times and things to check, and the route on a map](docs/tour.jpg)

**A shared list**

![A home two people disagree on, with both votes, the difference that matters and their comments](docs/shared.jpg)

**A decision report**

![The top three homes side by side, with the price at which each would come first](docs/report.jpg)

**On a phone**

<img src="docs/together-phone.jpg" alt="Homes for two on a phone" width="260">

## How it's built

React, TypeScript and Vite, with Leaflet for the map and plain CSS.

| File | Job |
|---|---|
| `src/api.ts` | Everything that talks to the agent, including the event stream |
| `src/types.ts` | The shapes the agent sends |
| `src/useChat.ts` | The open chat and sending messages |
| `src/blocks/` | One view for each kind of result |
| `src/Sharing.tsx`, `src/useSharedList.ts` | The list for two, read again every ten seconds while it's open |
| `src/Taste.tsx`, `src/Priorities.tsx` | What you value, learned or stated |
| `src/App.tsx` | The page, and what is shared between its parts |

The agent decides what is true; this decides how it looks. No cost or ranking is computed here.

```bash
npm run lint
npm test
npm run build
npm run test:browser   # needs Google Chrome
```

The browser tests run the built app on desktop and phone sizes. They replay real answers saved in `e2e/recorded`, so they need no
agent and no model. With an agent running, `node e2e/record.mjs` records them again.

## Putting a copy online

First put the agent online, following its
[deployment guide](https://github.com/WebPro9369/porchlight-agent/blob/main/docs/deploy.md), and list this site in its
`PORCHLIGHT_ORIGINS`. Then, for GitHub Pages:

1. In the repository's settings, under Pages, choose **GitHub Actions** as the source.
2. Under Secrets and variables, Actions, add a repository **variable** named `AGENT_URL` with the agent's `https://` address.
3. Run the **publish** workflow from the Actions tab. It never runs by itself.

Invite links to a shared list use the address the site is open at, so they only reach someone else once a copy is online. The secret in a
link comes after the `#`, which browsers don't send to servers.

For another host, build with `VITE_AGENT_URL=https://... npm run build` and serve `dist`. Add `-- --base /some/path/` when
the site isn't at the root of its address.

When the agent says its model is run by another company, or that chats are deleted after some days, a line under the message box tells
visitors.

## License

The code is [MIT](LICENSE). Map data is © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright). The map uses
OpenStreetMap's public tile server, which is fine for trying this out. Use your own tile provider for anything busier.
