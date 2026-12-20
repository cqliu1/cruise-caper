# Cruise Caper

A Clue-style deduction game for 3 to 6 players aboard the MS Batory. Find who stole the Lucky Star Sapphires and where they are hidden. Plays in any PC or phone browser and installs as an app (PWA).

## Play locally

```
npm install
npm run dev
```

Open the URL printed in the terminal. Pass-and-play mode works with no server. Phones on the same Wi-Fi can open the Network URL.

## Online multiplayer

Run the boardgame.io server on port 8000:

```
npm run server
```

Then open "Play online" in the app and enter the server URL. Set `VITE_SERVER_URL` at build time to change the default.

## Install as an app

```
npm run build
npm run preview
```

Then use the browser's Install / Add to Home Screen option.

## Tests

```
npm test
```

## Project layout

- `src/game`: rules, cards and ship layout (`data.ts`, `game.ts`)
- `src/three`: 3D ship
- `src/ui`: panels
- `server`: online server

## Rules in this build

- 3 decks of 4 rooms.
- Up to 3 steps a turn, moving to a neighbouring room.
- Fore/aft stairs move one deck per step. The lift moves to any deck in one step.
- The sealed envelope holds 1 suspect and 1 hiding place.
- Actions: Search, Check an alibi, Inspect the safe ledger.
- One accusation per player. A wrong accusation means that player is out.

Not yet in this build: event cards.

## Tech

Vite, React, React Three Fiber / drei, boardgame.io, vite-plugin-pwa.
