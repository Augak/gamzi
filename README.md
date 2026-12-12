# Gamzi

A mobile-first React/Vite game hub. Start with `corepack pnpm install`, then `corepack pnpm dev`; production output is created with `corepack pnpm build`.

## Game integration

Add each game as a `.tsx` module under `src/games/` (subfolders are supported). The default export must be a React component accepting `{ seed: string; onWin: (result: { hints: number; moves: number }) => void }`. `seed` is shareable, and a winning game should call `onWin` once per completed run. Game controls, hints, and move counts belong to the game component.

## Included shell

The shell discovers game modules, creates seeded challenge links, stores local wins/tutorial completion/awards, and provides four navigation views. Rank data is local to this device. Race is a practice visualization with explicitly simulated paces; live rooms and real opponents are not implemented. The PWA service worker caches the app shell and same-origin assets after first load for offline use. No remote image assets are required.
