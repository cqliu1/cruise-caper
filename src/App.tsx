import { useMemo, useState } from 'react';
import { Client } from 'boardgame.io/react';
import { Local, SocketIO } from 'boardgame.io/multiplayer';
import { LobbyClient } from 'boardgame.io/client';
import { CruiseCaper } from './game/game';
import { Board } from './ui/Board';

const DEFAULT_SERVER =
  import.meta.env.VITE_SERVER_URL ?? `${location.protocol}//${location.hostname}:8000`;

type Mode =
  | { kind: 'home' }
  | { kind: 'local'; numPlayers: number; matchID: string }
  | { kind: 'online'; server: string; matchID: string; playerID: string; credentials: string };

const Loading = () => <div className="curtain"><div className="curtain-box"><p>Boarding…</p></div></div>;

function LocalGame({ numPlayers, matchID, onLeave }: { numPlayers: number; matchID: string; onLeave: () => void }) {
  const GameClient = useMemo(
    () => Client({ game: CruiseCaper, board: Board, numPlayers, multiplayer: Local(), debug: false, loading: Loading }),
    [numPlayers],
  );
  const [seat, setSeat] = useState('0');
  return <GameClient matchID={matchID} playerID={seat} passAndPlay onSwitchSeat={setSeat} onLeave={onLeave} />;
}

function OnlineGame({ server, matchID, playerID, credentials, onLeave }: Extract<Mode, { kind: 'online' }> & { onLeave: () => void }) {
  const GameClient = useMemo(
    () => Client({ game: CruiseCaper, board: Board, multiplayer: SocketIO({ server }), debug: false, loading: Loading }),
    [server],
  );
  return (
    <>
      <div className="match-code">Game code <b>{matchID}</b></div>
      <GameClient matchID={matchID} playerID={playerID} credentials={credentials} onLeave={onLeave} />
    </>
  );
}

function Home({ onStart }: { onStart: (m: Mode) => void }) {
  const [players, setPlayers] = useState(3);
  const [server, setServer] = useState(DEFAULT_SERVER);
  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const join = async (matchID: string) => {
    const lobby = new LobbyClient({ server });
    const match = await lobby.getMatch(CruiseCaper.name!, matchID);
    const seat = match.players.find((p) => !p.name);
    if (!seat) throw new Error('That game is full.');
    const { playerCredentials } = await lobby.joinMatch(CruiseCaper.name!, matchID, {
      playerID: String(seat.id),
      playerName: name || `Player ${seat.id + 1}`,
    });
    onStart({ kind: 'online', server, matchID, playerID: String(seat.id), credentials: playerCredentials });
  };

  const run = async (fn: () => Promise<void>) => {
    setBusy(true);
    setError('');
    try { await fn(); } catch (e) { setError(e instanceof Error ? e.message : String(e)); } finally { setBusy(false); }
  };

  return (
    <div className="home">
      <div className="home-box">
        <p className="eyebrow">MS Batory · Three decks, one thief</p>
        <h1>Cruise Caper</h1>
        <p>The Lucky Star Sapphires are gone from the purser’s safe. Find who took them and where they are hidden.</p>

        <div className="field">
          <span>Players</span>
          <div className="seg">
            {[2, 3, 4, 5, 6].map((n) => (
              <button key={n} className={players === n ? 'on' : ''} onClick={() => setPlayers(n)}>{n}</button>
            ))}
          </div>
        </div>

        <button className="primary big" onClick={() => onStart({ kind: 'local', numPlayers: players, matchID: `local-${Date.now()}` })}>
          Pass and play on this device
        </button>

        <details className="online">
          <summary>Play online</summary>
          <label>Server<input value={server} onChange={(e) => setServer(e.target.value)} /></label>
          <label>Your name<input value={name} onChange={(e) => setName(e.target.value)} placeholder="Optional" /></label>
          <button disabled={busy} onClick={() => run(async () => {
            const lobby = new LobbyClient({ server });
            const { matchID } = await lobby.createMatch(CruiseCaper.name!, { numPlayers: players });
            await join(matchID);
          })}>Create a {players}-player game</button>
          <div className="row">
            <input value={code} onChange={(e) => setCode(e.target.value.trim())} placeholder="Game code" />
            <button disabled={busy || !code} onClick={() => run(() => join(code))}>Join</button>
          </div>
          {error && <p className="error">{error}</p>}
        </details>
      </div>
    </div>
  );
}

export default function App() {
  const [mode, setMode] = useState<Mode>({ kind: 'home' });
  const leave = () => setMode({ kind: 'home' });
  if (mode.kind === 'local') return <LocalGame key={mode.matchID} numPlayers={mode.numPlayers} matchID={mode.matchID} onLeave={leave} />;
  if (mode.kind === 'online') return <OnlineGame {...mode} onLeave={leave} />;
  return <Home onStart={setMode} />;
}
