// Online multiplayer server: `npm run server`, then point the app at http://<host>:8000.
import { Server, Origins } from 'boardgame.io/server';
import { CruiseCaper } from '../src/game/game';

const port = Number(process.env.PORT ?? 8000);
const extraOrigins = (process.env.ORIGINS ?? '').split(',').filter(Boolean);

const server = Server({
  games: [CruiseCaper],
  origins: [Origins.LOCALHOST_IN_DEVELOPMENT, /^https?:\/\/(192\.168|10\.|172\.(1[6-9]|2\d|3[01]))[\d.]*(:\d+)?$/, ...extraOrigins],
});

server.run(port, () => console.log(`Cruise Caper server on :${port}`));
