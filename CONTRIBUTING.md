# Contributing

Run `npm run lint`, `npm test` and `npm run test:browser` before opening a pull request.

- Don't compute costs, rankings or facts here. If a view needs a number, the agent should send it.
- A new kind of block needs its type in `src/types.ts` and its view in `src/blocks/`.
- If the agent's blocks change, record its answers again with `node e2e/record.mjs`.
- Check changes with the keyboard, on a narrow window, and in both light and dark.
