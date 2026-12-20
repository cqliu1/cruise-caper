import { useEffect, useMemo, useState } from 'react';
import type { BoardProps } from 'boardgame.io/react';
import {
  type CruiseCaperState, type GameOver,
  askable, ledgerOpen, moveRules, movable, playerName, rewardMet,
} from '../game/game';
import {
  EVENT_BY_ID, QUESTION_BY_KIND, ROOM_BY_ID, SUSPECTS, SUSPECT_BY_ID, MAX_QUESTIONS,
  type QCard, type RoomId, type SuspectId, type Trait,
  distancesFrom, qKind, questionText, traitLine,
} from '../game/data';
import { Ship3D } from '../three/Ship3D';

interface ExtraProps {
  /** Pass-and-play: one device, seats swap behind a curtain. */
  passAndPlay?: boolean;
  onSwitchSeat?: (seat: string) => void;
  onLeave?: () => void;
}

type Props = BoardProps<CruiseCaperState> & ExtraProps;
type Tab = 'hand' | 'notes' | 'asks' | 'log';

function CharacterCard({ id, note }: { id: SuspectId; note?: string }) {
  const s = SUSPECT_BY_ID[id];
  return (
    <div className="card-chip suspect">
      <span className="card-kind">Character{note ? ` · ${note}` : ''}</span>
      <span className="card-name">{s.name}</span>
      <span className="card-sub">{s.title}</span>
      <span className="card-traits">{traitLine(s)}</span>
      <span className="card-sub">Starts: {ROOM_BY_ID[s.start].name}</span>
    </div>
  );
}

function QuestionChip({ card, selected, onClick }: { card: QCard; selected?: boolean; onClick?: () => void }) {
  const k = qKind(card);
  return (
    <button className={`q-chip${k === 'tally' ? ' tally' : ''}${selected ? ' on' : ''}`} onClick={onClick} disabled={!onClick} aria-pressed={selected}>
      {QUESTION_BY_KIND[k].name}
    </button>
  );
}

function Notepad({ storageKey, hand }: { storageKey: string; hand: SuspectId[] }) {
  const [marks, setMarks] = useState<Record<string, boolean>>(() => {
    try {
      const saved = localStorage.getItem(storageKey);
      if (saved) return JSON.parse(saved);
    } catch { /* ignore */ }
    return Object.fromEntries(hand.map((c) => [c, true]));
  });
  useEffect(() => { localStorage.setItem(storageKey, JSON.stringify(marks)); }, [storageKey, marks]);
  return (
    <div className="notepad">
      <p className="small">Cross off everyone who can’t be the thief.</p>
      {SUSPECTS.map((s) => (
        <label key={s.id} className={`note-row${marks[s.id] ? ' crossed' : ''}`}>
          <input type="checkbox" checked={!!marks[s.id]} onChange={(e) => setMarks({ ...marks, [s.id]: e.target.checked })} />
          <span>
            {s.name}
            <span className="note-traits">{traitLine(s)} · {ROOM_BY_ID[s.start].deck}</span>
          </span>
          {hand.includes(s.id) && <span className="mine">yours</span>}
        </label>
      ))}
    </div>
  );
}

export function Board({ G, ctx, moves, playerID, matchID, passAndPlay, onSwitchSeat, onLeave }: Props) {
  const gameover = ctx.gameover as GameOver | undefined;
  const stagePlayer = ctx.activePlayers ? Object.keys(ctx.activePlayers)[0] : null;
  const seatNeeded = stagePlayer ?? ctx.currentPlayer;
  const [tab, setTab] = useState<Tab>('hand');
  const [picked, setPicked] = useState<QCard[]>([]);
  const [target, setTarget] = useState('');
  const [swapA, setSwapA] = useState<SuspectId>('ashworth');
  const [swapB, setSwapB] = useState<SuspectId>('whitcombe');
  const [inspectWho, setInspectWho] = useState('');
  const [accusing, setAccusing] = useState(false);
  const [accused, setAccused] = useState<SuspectId[]>([]);
  const [discarding, setDiscarding] = useState<QCard[]>([]);
  const [moving, setMoving] = useState<SuspectId | null>(null);

  const me = playerID != null ? G.players[playerID] : undefined;
  const myTurn = !gameover && playerID === ctx.currentPlayer && !stagePlayer;
  const room: RoomId | undefined = moving ? G.pawns[moving] : undefined;
  const others = ctx.playOrder.filter((id) => id !== playerID);
  const event = EVENT_BY_ID[G.event];
  const myTask = G.task && G.task.player === playerID ? G.task : null;

  // Clear the question cards picked when the turn changes.
  useEffect(() => { setPicked([]); setDiscarding([]); setMoving(null); }, [ctx.turn]);

  const reachable = useMemo(() => {
    const set = new Set<RoomId>();
    if (!myTurn || !room || !moving || G.frozen.includes(moving) || G.collected || G.investigated || G.task || me?.eliminated) return set;
    const d = distancesFrom(room, moveRules(G));
    for (const [r, n] of Object.entries(d)) if (n! > 0 && n! <= G.stepsLeft) set.add(r as RoomId);
    return set;
  }, [myTurn, room, moving, G.frozen, G.collected, G.investigated, G.task, G.stepsLeft, me?.eliminated, G.event]);

  // Pass-and-play curtain: hide everything until the right person holds the device.
  if (passAndPlay && !gameover && playerID !== seatNeeded) {
    return (
      <div className="curtain">
        <div className="curtain-box">
          <p className="eyebrow">Pass the device</p>
          <h2>{playerName(seatNeeded)}</h2>
          <p>{stagePlayer ? 'You have a card to show.' : 'It’s your turn.'} Make sure nobody else is looking.</p>
          <button className="primary" onClick={() => onSwitchSeat?.(seatNeeded)}>I’m ready</button>
        </div>
      </div>
    );
  }

  if (!me) {
    return <div className="curtain"><div className="curtain-box"><p>Spectating…</p></div></div>;
  }

  const canMove = myTurn && !me.eliminated && !G.task && !G.collected && !G.investigated && G.stepsLeft > 0;
  const canInvestigate = myTurn && !me.eliminated && !G.investigated && !G.task;
  /** Wireless Telegram lets the first player ask a second question. */
  const canAsk = myTurn && !me.eliminated && !G.task && (!G.investigated || G.extraAsk);
  const canCollect = myTurn && !me.eliminated && !G.collected && !G.investigated && !G.task && rewardMet(G);
  const targets = askable(G, ctx, playerID!);
  const askTarget = targets.includes(target) ? target : targets[0];
  const traits = [...new Set(picked.map(qKind).filter((k) => k !== 'tally'))] as Trait[];
  const tally = picked.some((c) => qKind(c) === 'tally');
  const extra = me.questions.length - MAX_QUESTIONS;
  const inspectTarget = others.includes(inspectWho) ? inspectWho : others[0];

  const toggle = (c: QCard) => setPicked((p) => (p.includes(c) ? p.filter((x) => x !== c) : [...p, c]));

  return (
    <div className="board">
      <div className="ship-view">
        <Ship3D
          pawns={G.pawns}
          currentRoom={room}
          reachable={reachable}
          selected={moving}
          onRoomClick={(r) => moving && reachable.has(r) && moves.move(moving, r)}
          onPawnClick={(s) => canMove && setMoving(s)}
        />
        <div className="ship-hint">Drag to turn the ship · pinch or scroll to zoom</div>
      </div>

      <aside className="panel">
        <header className="panel-head">
          <div className="who">
            <div>
              <div className="who-name">{playerName(playerID!)}</div>
              <div className="who-room">{me.hand.length} character card{me.hand.length === 1 ? '' : 's'} · {me.questions.length} question card{me.questions.length === 1 ? '' : 's'}</div>
            </div>
          </div>
          {onLeave && <button className="link" onClick={onLeave}>Leave</button>}
        </header>

        {!gameover && (
          <div className="event-bar">
            <div><span className="eyebrow">Round {G.round} event</span> <b>{event.name}</b></div>
            <div className="small">{event.effect}</div>
            <div className="small">Reward: take a question card if you move a character {event.reward}.</div>
          </div>
        )}

        {gameover ? (
          <section className="status win">
            <h3>{gameover.winner != null ? `${playerName(gameover.winner)} solved the caper!` : 'The thief slipped ashore.'}</h3>
            <p>The envelope held <b>{gameover.solution.map((s) => SUSPECT_BY_ID[s].name).join(', ')}</b>.</p>
            {onLeave && <button className="primary" onClick={onLeave}>New game</button>}
          </section>
        ) : myTask?.kind === 'inspectCard' ? (
          <section className="status alert">
            <h3>Captain’s Inspection</h3>
            <p>Pick one character card to show face up to everyone.</p>
            <div className="row">
              {me.hand.filter((c) => !G.faceUp.some((f) => f.card === c)).map((c) => (
                <button key={c} className="primary" onClick={() => moves.showFaceUp(c)}>{SUSPECT_BY_ID[c].name}</button>
              ))}
            </div>
          </section>
        ) : myTask?.kind === 'swap' ? (
          <section className="status alert">
            <h3>Lost Passenger List</h3>
            <p>Swap any two character pawns on the board.</p>
            <div className="row">
              <select value={swapA} onChange={(e) => setSwapA(e.target.value as SuspectId)}>{SUSPECTS.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</select>
              <select value={swapB} onChange={(e) => setSwapB(e.target.value as SuspectId)}>{SUSPECTS.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</select>
            </div>
            <button className="primary" disabled={swapA === swapB} onClick={() => moves.swapPawns(swapA, swapB)}>Swap them</button>
          </section>
        ) : myTask?.kind === 'inspectTarget' ? (
          <section className="status alert">
            <h3>Captain’s Inspection</h3>
            <p>Name a player. They show one character card face up to everyone.</p>
            <div className="row">
              <select value={inspectTarget} onChange={(e) => setInspectWho(e.target.value)}>
                {others.map((id) => <option key={id} value={id}>{playerName(id)}</option>)}
              </select>
              <button className="primary" onClick={() => moves.inspect(inspectTarget)}>Inspect</button>
            </div>
          </section>
        ) : myTurn ? (
          <section className="status">
            <h3>Your turn</h3>
            {me.eliminated ? <p>You are out of the running.</p> : (
              <>
                {canMove && (
                  <div className="action">
                    <div className="action-title">Move characters ({G.stepsLeft} step{G.stepsLeft === 1 ? '' : 's'} left)</div>
                    <p className="small">
                      {moving
                        ? `Tap a gold room to move ${SUSPECT_BY_ID[moving].name}, or pick another character.`
                        : 'Pick any character (here or on the ship), then tap a gold room. Split your steps among as many characters as you like.'}
                    </p>
                    <div className="row pawn-picker">
                      {SUSPECTS.map((x) => (
                        <button
                          key={x.id}
                          className={`pawn-chip${moving === x.id ? ' on' : ''}`}
                          disabled={!movable(G).includes(x.id)}
                          title={G.frozen.includes(x.id) ? 'Stuck below decks in the Power Cut' : ROOM_BY_ID[G.pawns[x.id]].name}
                          onClick={() => setMoving(moving === x.id ? null : x.id)}
                        >
                          <span className="dot" style={{ background: x.color }} />
                          {x.id === 'cats' ? 'The cats' : x.name.replace(/^(Lady|Colonel) /, '').split(' ')[0]}
                          <span className="room-tag">{ROOM_BY_ID[G.pawns[x.id]].name}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}
                {!canMove && !G.investigated && !G.collected && G.stepsLeft === 0 && <p className="small">No steps left.</p>}

                {canCollect && (
                  <div className="action reward">
                    <div className="action-title">You earned a question card. Pick one:</div>
                    <div className="row">
                      {G.bank.map((c, i) => <QuestionChip key={c} card={c} onClick={() => moves.collect(i)} />)}
                      <button onClick={() => moves.collect('deck')}>Top of the deck</button>
                    </div>
                  </div>
                )}

                {canAsk && (
                  <div className="action">
                    <div className="action-title">Ask a question</div>
                    {me.questions.length > 0 ? (
                      <>
                        <p className="small">Pick the question cards to play:</p>
                        <div className="row">
                          {me.questions.map((c) => <QuestionChip key={c} card={c} selected={picked.includes(c)} onClick={() => toggle(c)} />)}
                        </div>
                      </>
                    ) : (
                      <p className="small">You have no question cards, so the top card of the deck will be played for you.</p>
                    )}
                    <div className="row">
                      <select value={askTarget} onChange={(e) => setTarget(e.target.value)}>
                        {targets.map((id) => <option key={id} value={id}>{playerName(id)}</option>)}
                      </select>
                    </div>
                    {traits.length > 0 && <p className="question">“{questionText(traits, tally)}”</p>}
                    {tally && traits.length === 0 && <p className="small">A Purser’s Tally needs at least one trait card.</p>}
                    <button
                      className="primary"
                      disabled={!askTarget || (me.questions.length > 0 && traits.length === 0)}
                      onClick={() => { moves.ask(askTarget, me.questions.length > 0 ? picked : []); setPicked([]); }}
                    >{me.questions.length > 0 ? 'Ask' : 'Draw and ask'}</button>
                  </div>
                )}

                {canInvestigate && ledgerOpen(G) && (
                  <div className="action">
                    <div className="action-title">Or inspect the safe ledger</div>
                    <p className="small">See one random character card from a player’s hand.</p>
                    <div className="row">
                      {others.map((id) => <button key={id} onClick={() => moves.inspectLedger(id)}>{playerName(id)}</button>)}
                    </div>
                  </div>
                )}
                {myTurn && G.movedIntoLedger && G.event === 'purser' && <p className="small">The purser has been called away: no ledger this round.</p>}

                {extra > 0 && (
                  <div className="action">
                    <div className="action-title">You hold {me.questions.length} question cards. Discard {extra} to end your turn.</div>
                    <div className="row">
                      {me.questions.map((c) => (
                        <QuestionChip key={c} card={c} selected={discarding.includes(c)} onClick={() => setDiscarding((d) => (d.includes(c) ? d.filter((x) => x !== c) : [...d, c]))} />
                      ))}
                    </div>
                  </div>
                )}

                <div className="row end-row">
                  {!me.accused && <button className="danger" onClick={() => { setAccused([]); setAccusing(true); }}>Accuse…</button>}
                  <button className="primary" disabled={extra > 0 && discarding.length !== extra} onClick={() => moves.endTurn(extra > 0 ? discarding : [])}>End turn</button>
                </div>
              </>
            )}
          </section>
        ) : (
          <section className="status muted">
            <h3>
              {G.task ? `Waiting for ${playerName(G.task.player)}` : `${playerName(ctx.currentPlayer)}’s turn`}
            </h3>
            {me.eliminated && <p>You are out of the running, but you still answer questions.</p>}
          </section>
        )}

        <nav className="tabs">
          {(['hand', 'notes', 'asks', 'log'] as Tab[]).map((t) => (
            <button key={t} className={tab === t ? 'on' : ''} onClick={() => setTab(t)}>
              {{ hand: 'Hand', notes: 'Notepad', asks: `Questions (${G.asks.length})`, log: 'Log' }[t]}
            </button>
          ))}
        </nav>
        <section className="tab-body">
          {tab === 'hand' && (
            <>
              <h4 className="sub">Your character cards (none of them is a thief)</h4>
              <div className="hand">{me.hand.map((c) => <CharacterCard key={c} id={c} note={G.faceUp.some((f) => f.card === c) ? 'face up' : undefined} />)}</div>
              <h4 className="sub">Your question cards ({me.questions.length}/{MAX_QUESTIONS})</h4>
              <div className="row">{me.questions.map((c) => <QuestionChip key={c} card={c} />)}</div>
              <h4 className="sub">The bank</h4>
              <div className="row">{G.bank.map((c) => <QuestionChip key={c} card={c} />)}</div>
              {G.faceUp.length > 0 && (
                <>
                  <h4 className="sub">Face up on the table</h4>
                  <div className="hand">{G.faceUp.map((f) => <CharacterCard key={f.card} id={f.card} note={playerName(f.by)} />)}</div>
                </>
              )}
              {me.clues.length > 0 && (
                <>
                  <h4 className="sub">Safe ledger (only you can see this)</h4>
                  <ol className="list">{me.clues.map((c, i) => <li key={i}>{c}</li>)}</ol>
                </>
              )}
            </>
          )}
          {tab === 'notes' && <Notepad storageKey={`cc-notes-${matchID}-${playerID}`} hand={me.hand} />}
          {tab === 'asks' && (G.asks.length ? (
            <ol className="list">
              {[...G.asks].reverse().map((a, i) => (
                <li key={i}>
                  <b>{playerName(a.asker)}</b> → <b>{playerName(a.target)}</b>: {questionText(a.traits, a.tally)}{' '}
                  <b>{typeof a.answer === 'number' ? a.answer : a.answer ? 'Yes' : 'No'}</b>
                </li>
              ))}
            </ol>
          ) : <p className="small">Every question and answer is recorded here for everyone.</p>)}
          {tab === 'log' && <ol className="list">{[...G.log].reverse().map((l, i) => <li key={i}>{l}</li>)}</ol>}
        </section>
      </aside>

      {accusing && (
        <div className="modal" role="dialog" aria-modal="true">
          <div className="modal-box">
            <h3>{G.thiefCount === 1 ? 'Name the thief' : 'Name all three thieves'}</h3>
            <p className="small">You get one accusation. If you are wrong, you are out of the running.</p>
            <div className="accuse-grid">
              {SUSPECTS.map((s) => (
                <label key={s.id} className="note-row">
                  <input
                    type="checkbox"
                    checked={accused.includes(s.id)}
                    onChange={(e) => setAccused((a) => (e.target.checked ? (G.thiefCount === 1 ? [s.id] : [...a, s.id].slice(-G.thiefCount)) : a.filter((x) => x !== s.id)))}
                  />
                  {s.name}
                </label>
              ))}
            </div>
            <div className="row">
              <button onClick={() => setAccusing(false)}>Cancel</button>
              <button className="danger" disabled={accused.length !== G.thiefCount} onClick={() => { moves.accuse(accused); setAccusing(false); }}>Open the envelope</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
