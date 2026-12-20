# Cruise Caper

A deduction game for 2 to 6 players aboard the MS Batory. Find who stole the Lucky Star Sapphires. Plays in any PC or phone browser and installs as an app (PWA).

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

- 2 to 6 players. 13 characters, each with an age, sex and role (the ship's cats have no age, count as male and female, and are crew).
- The sealed envelope holds 1 thief, or 3 thieves in a two-player game. The other character cards are dealt; none of them is a thief.
- Each round turns up an event that changes the rules and says how to earn question cards.
- Nobody owns a pawn. On your turn: spend 4 steps moving any characters, split however you like (through a door to the next room on the same deck, one flight of stairs, or one lift ride to any deck), take a question card if one of your moves met the event's reward, then ask one player one question using the trait cards you play (add a Purser's Tally to ask "how many"), or inspect the safe ledger if you moved a character into the Purser's Office.
- One accusation per player. Wrong means you're out; the last detective standing wins.
- Add `?lineup` to the URL for a close-up of all 13 character pawns.

## Tech

Vite, React, React Three Fiber / drei, boardgame.io, vite-plugin-pwa.
