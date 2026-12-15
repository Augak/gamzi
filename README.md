<p align="center"><img src="./docs/gamzi-banner.svg" alt="Gamzi: a home for short puzzle breaks" width="100%" /></p>

<div align="center">

### A small, mobile-first home for thoughtful puzzle breaks.

[**Play the live preview →**](https://gamzi.vercel.app) · [Browse the source](https://github.com/Augak/gamzi)

</div>

Gamzi is a React + TypeScript puzzle hub built with Vite. Pick a game, play a seeded challenge, and keep your progress on this device. It is an active prototype—not a connected multiplayer service.

## At a glance

| | What is here |
|:--|:--|
| 🧩 **Nine puzzle modules** | Crossclimb, Mini Sudoku, Patches, Pinpoint, Queens, Sumbreak, Tango, Wend, and Zip. The hub discovers game modules from `src/games/`. |
| 🔗 **Seeded challenges** | Challenge links carry a seed so the same puzzle can be opened again or shared. |
| 🏅 **Personal progress** | Wins, tutorials, and awards are saved locally. The Ranks view is device-local; it is not a global leaderboard. |
| 🏁 **Practice race view** | Race paces are explicitly simulated. There are no live rooms or human opponents. |
| 📲 **Installable web app** | A service worker caches the app shell and same-origin assets after the first load, enabling offline use where the browser supports it. |

> **Prototype boundary:** saved results are local to the browser/device. Gamzi does not currently provide accounts, cross-device sync, or live multiplayer.

## Try it

Open [gamzi.vercel.app](https://gamzi.vercel.app) in a modern browser. Choose a game from the Games view; use the bottom navigation to explore Games, Race, Ranks, and Awards.

## Run locally

You will need Node.js with Corepack available. From the repository root:

```sh
corepack pnpm install
corepack pnpm dev
```

Vite prints the local development URL. To type-check and create a production bundle:

```sh
corepack pnpm build
```

To serve the built bundle locally:

```sh
corepack pnpm preview
```

## Add a game

1. Add a `.tsx` or `.ts` module under `src/games/` (nested folders are supported).
2. Export a React component as the module default. It receives `seed: string` and `onWin(result)`, where `result` contains numeric `hints` and `moves`.
3. Use the seed to make the challenge reproducible, and call `onWin` once when a run is completed. Keep game controls, hint logic, and move counting inside the component.

The hub derives the displayed title from the module filename and discovers eligible default exports at build time.

## Project map

```text
src/
├── App.tsx          # Hub shell, navigation, game discovery, and views
├── components/      # Shared cards, navigation, modals, tutorials, and toasts
├── engine/          # Puzzle-generation helpers
├── games/           # Independently composed game modules
├── lib/             # Local save and seed utilities
└── types.ts         # Shared game and save-data types
public/              # App icon, web manifest, and service worker
tests/               # Existing project tests
```

## Built with

React 18, TypeScript, Vite, Tailwind CSS 4, Framer Motion, and Lucide icons. Dependencies are managed with pnpm.

## Screenshot

<p align="center"><img src="./docs/screenshots/gamzi-home.png" alt="Gamzi mobile home screen with nine puzzle cards and Games, Race, Ranks, and Awards navigation" width="300" /></p>

Captured from the [live preview](https://gamzi.vercel.app).
