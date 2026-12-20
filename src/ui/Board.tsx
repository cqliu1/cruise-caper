import { useEffect, useMemo, useState } from 'react';
import type { BoardProps } from 'boardgame.io/react';
import type { CruiseCaperState, GameOver } from '../game/game';
import {
  HIDING_PLACES, LEDGER_ROOM, ROOM_BY_ID, SUSPECTS, SUSPECT_BY_ID,
  type CardId, type HidingId, type RoomId, type SuspectId,
  alibiSuspectInRoom, cardName, distancesFrom, hidingInRoom, isSuspect,
} from '../game/data';
import { Ship3D } from '../three/Ship3D';

interface ExtraProps {
  /** Pass-and-play: one device, seats swap behind a curtain. */
  passAndPlay?: boolean;
  onSwitchSeat?: (seat: string) => void;
  onLeave?: () => void;
}

type Props = BoardProps<CruiseCaperState> & ExtraProps;
type Tab = 'hand' | 'clues' | 'notes' | 'log';

const nameOf = (G: CruiseCaperState, id: string) => SUSPECT_BY_ID[G.players[id].suspect].name;

function CardChip({ card }: { card: CardId }) {
  const sus = isSuspect(card);
  return (
    <div className={`card-chip ${sus ? 'suspect' : 'hiding'}`}>
      <span className="card-kind">{sus ? 'Suspect' : 'Hiding place'}</span>
      <span className="card-name">{cardName(card)}</span>
      {sus && <span className="card-sub">{SUSPECT_BY_ID[card].title}</span>}
      {!sus && <span className="card-sub">{ROOM_BY_ID[HIDING_PLACES.find((h) => h.id === card)!.room].name}</span>}
    </div>
  );
}

function Notepad({ storageKey, hand }: { storageKey: string; hand: CardId[] }) {
  const [marks, setMarks] = useState<Record<string, boolean>>(() => {
    try {
      const saved = localStorage.getItem(storageKey);
      if (saved) return JSON.parse(saved);
    } catch { /* ignore */ }
    return Object.fromEntries(hand.map((c) => [c, true]));
  });
  useEffect(() => { localStorage.setItem(storageKey, JSON.stringify(marks)); }, [storageKey, marks]);
  const row = (id: CardId) => (
    <label key={id} className={`note-row${marks[id] ? ' crossed' : ''}`}>
      <input type="checkbox" checked={!!marks[id]} onChange={(e) => setMarks({ ...marks, [id]: e.target.checked })} />
      {cardName(id)}
      {hand.includes(id) && <span className="mine"> (in your hand)</span>}
    </label>
  );
  return (
    <div className="notepad">
      <h4>Suspects</h4>
      {SUSPECTS.map((s) => row(s.id))}
      <h4>Hiding places</h4>
      {HIDING_PLACES.map((h) => row(h.id))}
    </div>
  );
}

export function Board({ G, ctx, moves, playerID, matchID, passAndPlay, onSwitchSeat, onLeave }: Props) {
  const gameover = ctx.gameover as GameOver | undefined;
  const responder = ctx.activePlayers ? Object.keys(ctx.activePlayers)[0] : null;
  const seatNeeded = responder ?? ctx.currentPlayer;
  const [tab, setTab] = useState<Tab>('hand');
  const [searchSuspect, setSearchSuspect] = useState<SuspectId>('ashworth');
  const [accusing, setAccusing] = useState(false);
  const [accSuspect, setAccSuspect] = useState<SuspectId>('ashworth');
  const [accHiding, setAccHiding] = useState<HidingId>('champagne');
  const otherSeats = ctx.playOrder.filter((id) => id !== playerID);
  const [ledgerTarget, setLedgerTarget] = useState<string>(otherSeats[0] ?? '0');

  const me = playerID != null ? G.players[playerID] : undefined;
  const myTurn = !gameover && playerID === ctx.currentPlayer && !responder;
  const room: RoomId | undefined = me ? G.pawns[me.suspect] : undefined;

  const reachable = useMemo(() => {
    const set = new Set<RoomId>();
    if (!myTurn || !room || G.acted || me?.eliminated) return set;
    const d = distancesFrom(room);
    for (const [r, n] of Object.entries(d)) if (n > 0 && n <= G.stepsLeft) set.add(r as RoomId);
    return set;
  }, [myTurn, room, G.acted, G.stepsLeft, me?.eliminated]);

  // Pass-and-play curtain: hide everything until the right person holds the device.
  if (passAndPlay && !gameover && playerID !== seatNeeded) {
    return (
      <div className="curtain">
        <div className="curtain-box">
          <p className="eyebrow">Pass the device</p>
          <h2>{nameOf(G, seatNeeded)}</h2>
          <p>{responder ? 'You have a card to show.' : 'It’s your turn.'} Make sure nobody else is looking.</p>
          <button className="primary" onClick={() => onSwitchSeat?.(seatNeeded)}>I’m ready</button>
        </div>
      </div>
    );
  }

  if (!me || !room) {
    return <div className="curtain"><div className="curtain-box"><p>Spectating…</p></div></div>;
  }

  const blocked = me.blockedRoom === room;
  const canAct = myTurn && !G.acted && !G.pending && !me.eliminated && !blocked;
  const hiding = hidingInRoom(room);
  const alibi = alibiSuspectInRoom(room);
  const pending = G.pending;
  const iMustShow = pending && pending.responder === playerID;
  const showable = iMustShow ? me.hand.filter((c) => c === pending.suspect || c === pending.hiding) : [];

  return (
    <div className="board">
      <div className="ship-view">
        <Ship3D
          pawns={G.pawns}
          currentRoom={room}
          reachable={reachable}
          mySuspect={me.suspect}
          onRoomClick={(r) => reachable.has(r) && moves.move(r)}
        />
        <div className="ship-hint">Drag to turn the ship · pinch or scroll to zoom</div>
      </div>

      <aside className="panel">
        <header className="panel-head">
          <div className="who">
            <span className="dot" style={{ background: SUSPECT_BY_ID[me.suspect].color }} />
            <div>
              <div className="who-name">{SUSPECT_BY_ID[me.suspect].name}</div>
              <div className="who-room">{ROOM_BY_ID[room].name} · {ROOM_BY_ID[room].deck} deck</div>
            </div>
          </div>
          {onLeave && <button className="link" onClick={onLeave}>Leave</button>}
        </header>

        {gameover ? (
          <section className="status win">
            <h3>{gameover.winner != null ? `${nameOf(G, gameover.winner)} solved the caper!` : 'The thief slipped ashore.'}</h3>
            <p>
              The envelope held <b>{SUSPECT_BY_ID[gameover.solution.suspect].name}</b> and the{' '}
              <b>{HIDING_PLACES.find((h) => h.id === gameover.solution.hiding)!.name}</b>.
            </p>
            {onLeave && <button className="primary" onClick={onLeave}>New game</button>}
          </section>
        ) : iMustShow ? (
          <section className="status alert">
            <h3>Show a card to {nameOf(G, pending.asker)}</h3>
            <p>They named {SUSPECT_BY_ID[pending.suspect].name} and the {HIDING_PLACES.find((h) => h.id === pending.hiding)!.name}. Pick one to show in secret.</p>
            <div className="row">{showable.map((c) => <button key={c} className="primary" onClick={() => moves.showCard(c)}>{cardName(c)}</button>)}</div>
          </section>
        ) : myTurn ? (
          <section className="status">
            <h3>Your turn</h3>
            {me.eliminated ? <p>You are out of the running.</p> : (
              <>
                <p>
                  {G.acted ? 'You have acted this turn.' : G.stepsLeft > 0 ? `Tap a gold room to move (${G.stepsLeft} step${G.stepsLeft === 1 ? '' : 's'} left), then act.` : 'No steps left. Act or end your turn.'}
                  {blocked && !G.acted && ' You acted here last turn, so leave before acting here again.'}
                </p>
                <div className="actions">
                  {hiding && (
                    <div className="action">
                      <div className="action-title">Search the {hiding.name}</div>
                      <div className="row">
                        <select value={searchSuspect} onChange={(e) => setSearchSuspect(e.target.value as SuspectId)} disabled={!canAct}>
                          {SUSPECTS.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                        </select>
                        <button disabled={!canAct} onClick={() => moves.search(searchSuspect, hiding.id)}>Search</button>
                      </div>
                    </div>
                  )}
                  {alibi && (
                    <div className="action">
                      <div className="action-title">Check {alibi.name}’s alibi</div>
                      <p className="small">“{alibi.alibi}”</p>
                      <button disabled={!canAct} onClick={() => moves.checkAlibi()}>Check alibi</button>
                    </div>
                  )}
                  {room === LEDGER_ROOM && (
                    <div className="action">
                      <div className="action-title">Inspect the safe ledger</div>
                      <div className="row">
                        <select value={ledgerTarget} onChange={(e) => setLedgerTarget(e.target.value)} disabled={!canAct}>
                          {otherSeats.map((id) => <option key={id} value={id}>{nameOf(G, id)}</option>)}
                        </select>
                        <button disabled={!canAct} onClick={() => moves.inspectLedger(ledgerTarget)}>Inspect</button>
                      </div>
                    </div>
                  )}
                  {!hiding && !alibi && room !== LEDGER_ROOM && <p className="small">This room has no action.</p>}
                </div>
                <div className="row end-row">
                  {!me.accused && <button className="danger" onClick={() => setAccusing(true)}>Accuse…</button>}
                  <button className="primary" onClick={() => moves.endTurn()}>End turn</button>
                </div>
              </>
            )}
          </section>
        ) : (
          <section className="status muted">
            <h3>{pending ? `Waiting for ${nameOf(G, pending.responder)} to show a card` : `${nameOf(G, ctx.currentPlayer)}’s turn`}</h3>
            {me.eliminated && <p>You are out of the running, but you still show cards.</p>}
          </section>
        )}

        <nav className="tabs">
          {(['hand', 'clues', 'notes', 'log'] as Tab[]).map((t) => (
            <button key={t} className={tab === t ? 'on' : ''} onClick={() => setTab(t)}>
              {{ hand: 'Hand', clues: `Clues (${me.clues.length})`, notes: 'Notepad', log: 'Log' }[t]}
            </button>
          ))}
        </nav>
        <section className="tab-body">
          {tab === 'hand' && <div className="hand">{me.hand.map((c) => <CardChip key={c} card={c} />)}</div>}
          {tab === 'clues' && (me.clues.length ? <ol className="list">{me.clues.map((c, i) => <li key={i}>{c}</li>)}</ol> : <p className="small">Clues you learn appear here. Only you can see them.</p>)}
          {tab === 'notes' && <Notepad storageKey={`cc-notes-${matchID}-${playerID}`} hand={me.hand} />}
          {tab === 'log' && <ol className="list">{[...G.log].reverse().map((l, i) => <li key={i}>{l}</li>)}</ol>}
        </section>
      </aside>

      {accusing && (
        <div className="modal" role="dialog" aria-modal="true">
          <div className="modal-box">
            <h3>Make your accusation</h3>
            <p className="small">You get one accusation. If you are wrong on either card, you are out of the running.</p>
            <label>Thief
              <select value={accSuspect} onChange={(e) => setAccSuspect(e.target.value as SuspectId)}>
                {SUSPECTS.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
              </select>
            </label>
            <label>Hiding place
              <select value={accHiding} onChange={(e) => setAccHiding(e.target.value as HidingId)}>
                {HIDING_PLACES.map((h) => <option key={h.id} value={h.id}>{h.name}</option>)}
              </select>
            </label>
            <div className="row">
              <button onClick={() => setAccusing(false)}>Cancel</button>
              <button className="danger" onClick={() => { moves.accuse(accSuspect, accHiding); setAccusing(false); }}>Open the envelope</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
