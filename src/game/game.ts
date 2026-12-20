import type { Game, Ctx } from 'boardgame.io';
import { INVALID_MOVE } from 'boardgame.io/core';
import {
  type CardId, type HidingId, type RoomId, type SuspectId,
  SUSPECTS, HIDING_PLACES, HIDING_BY_ID, SUSPECT_BY_ID, LEDGER_ROOM, STEPS_PER_TURN,
  alibiSuspectInRoom, cardName, distancesFrom, hidingInRoom,
} from './data';

export interface PlayerState {
  suspect: SuspectId;
  hand: CardId[];
  /** Out of the running after a wrong accusation. */
  eliminated: boolean;
  accused: boolean;
  /** Room you acted in last; you must leave it before acting there again. */
  blockedRoom: RoomId | null;
  /** Clues only this player can see. */
  clues: string[];
}

export interface PendingSearch {
  asker: string;
  responder: string;
  suspect: SuspectId;
  hiding: HidingId;
}

export interface CruiseCaperState {
  players: Record<string, PlayerState>;
  /** Where every suspect pawn is, claimed or not. */
  pawns: Record<SuspectId, RoomId>;
  /** The sealed envelope. Hidden from everyone until the game ends. */
  envelope: { suspect: SuspectId; hiding: HidingId } | null;
  stepsLeft: number;
  acted: boolean;
  pending: PendingSearch | null;
  log: string[];
}

export interface GameOver {
  winner?: string;
  solution: { suspect: SuspectId; hiding: HidingId };
}

type Args = { G: CruiseCaperState; ctx: Ctx; playerID: string; events: any; random: any };

const playerName = (G: CruiseCaperState, id: string) => SUSPECT_BY_ID[G.players[id].suspect].name;

/** Seats after `from`, clockwise, not including `from`. */
function seatsAfter(ctx: Ctx, from: string): string[] {
  const order = ctx.playOrder;
  const i = order.indexOf(from);
  return [...order.slice(i + 1), ...order.slice(0, i)];
}

function myRoom(G: CruiseCaperState, playerID: string): RoomId {
  return G.pawns[G.players[playerID].suspect];
}

function canAct(G: CruiseCaperState, playerID: string): boolean {
  const p = G.players[playerID];
  return !G.acted && !G.pending && !p.eliminated && p.blockedRoom !== myRoom(G, playerID);
}

function finishAction(G: CruiseCaperState, playerID: string) {
  G.acted = true;
  G.stepsLeft = 0;
  G.players[playerID].blockedRoom = myRoom(G, playerID);
}

export const CruiseCaper: Game<CruiseCaperState> = {
  name: 'cruise-caper',
  minPlayers: 3,
  maxPlayers: 6,

  setup: ({ ctx, random }) => {
    const suspects = random.Shuffle(SUSPECTS.map((s) => s.id));
    const hidings = random.Shuffle(HIDING_PLACES.map((h) => h.id));
    const envelope = { suspect: suspects[0], hiding: hidings[0] };
    const deck: CardId[] = random.Shuffle([...suspects.slice(1), ...hidings.slice(1)]);

    const players: Record<string, PlayerState> = {};
    ctx.playOrder.forEach((id, i) => {
      players[id] = {
        suspect: SUSPECTS[i].id,
        hand: [],
        eliminated: false,
        accused: false,
        blockedRoom: null,
        clues: [],
      };
    });
    deck.forEach((card, i) => {
      players[ctx.playOrder[i % ctx.numPlayers]].hand.push(card);
    });

    const pawns = Object.fromEntries(SUSPECTS.map((s) => [s.id, s.start])) as Record<SuspectId, RoomId>;

    return {
      players,
      pawns,
      envelope,
      stepsLeft: STEPS_PER_TURN,
      acted: false,
      pending: null,
      log: ['The Lucky Star Sapphires are gone from the purser’s safe. The envelope is sealed.'],
    };
  },

  turn: {
    onBegin: ({ G }) => {
      G.stepsLeft = STEPS_PER_TURN;
      G.acted = false;
      G.pending = null;
    },
    order: {
      first: () => 0,
      next: ({ G, ctx }) => {
        for (let k = 1; k <= ctx.numPlayers; k++) {
          const pos = (ctx.playOrderPos + k) % ctx.numPlayers;
          if (!G.players[ctx.playOrder[pos]].eliminated) return pos;
        }
        return undefined;
      },
    },
    stages: {
      respond: {
        moves: {
          showCard: {
            move: ({ G, playerID, events }: Args, card: CardId) => {
              const p = G.pending;
              if (!p || p.responder !== playerID) return INVALID_MOVE;
              if (card !== p.suspect && card !== p.hiding) return INVALID_MOVE;
              if (!G.players[playerID].hand.includes(card)) return INVALID_MOVE;
              G.players[p.asker].clues.push(`${playerName(G, playerID)} showed you ${cardName(card)}.`);
              G.players[playerID].clues.push(`You showed ${cardName(card)} to ${playerName(G, p.asker)}.`);
              G.log.push(`${playerName(G, playerID)} showed ${playerName(G, p.asker)} a card.`);
              G.pending = null;
              events.endStage();
            },
            client: false,
          },
        },
      },
    },
  },

  moves: {
    /** Move your pawn to any room within your remaining steps. */
    move: ({ G, playerID }: Args, to: RoomId) => {
      const p = G.players[playerID];
      if (p.eliminated || G.acted || G.pending) return INVALID_MOVE;
      const from = myRoom(G, playerID);
      const d = distancesFrom(from)[to];
      if (d === undefined || d === 0 || d > G.stepsLeft) return INVALID_MOVE;
      G.stepsLeft -= d;
      G.pawns[p.suspect] = to;
      if (p.blockedRoom && p.blockedRoom !== to) p.blockedRoom = null;
    },

    search: {
      move: ({ G, ctx, playerID, events }: Args, suspect: SuspectId, hiding: HidingId) => {
        if (!canAct(G, playerID)) return INVALID_MOVE;
        const room = myRoom(G, playerID);
        if (hidingInRoom(room)?.id !== hiding || !SUSPECT_BY_ID[suspect]) return INVALID_MOVE;

        // Call the named suspect's pawn into this room.
        G.pawns[suspect] = room;
        for (const other of Object.values(G.players)) {
          if (other.suspect === suspect) other.blockedRoom = null;
        }
        G.log.push(`${playerName(G, playerID)} searched: “${SUSPECT_BY_ID[suspect].name} hid the sapphires in the ${HIDING_BY_ID[hiding].name}.”`);
        finishAction(G, playerID);

        for (const seat of seatsAfter(ctx, playerID)) {
          const held = G.players[seat].hand.filter((c) => c === suspect || c === hiding);
          if (held.length === 0) continue;
          if (held.length === 1) {
            G.players[playerID].clues.push(`${playerName(G, seat)} showed you ${cardName(held[0])}.`);
            G.players[seat].clues.push(`You showed ${cardName(held[0])} to ${playerName(G, playerID)}.`);
            G.log.push(`${playerName(G, seat)} showed ${playerName(G, playerID)} a card.`);
          } else {
            G.pending = { asker: playerID, responder: seat, suspect, hiding };
            events.setActivePlayers({ value: { [seat]: 'respond' } });
          }
          return;
        }
        G.players[playerID].clues.push(
          `Nobody could show ${SUSPECT_BY_ID[suspect].name} or the ${HIDING_BY_ID[hiding].name}. Each is in your hand or in the envelope.`,
        );
        G.log.push('Nobody could show a card.');
      },
      client: false,
    },

    checkAlibi: {
      move: ({ G, ctx, playerID }: Args) => {
        if (!canAct(G, playerID)) return INVALID_MOVE;
        const suspect = alibiSuspectInRoom(myRoom(G, playerID));
        if (!suspect) return INVALID_MOVE;
        finishAction(G, playerID);
        G.log.push(`${playerName(G, playerID)} checked ${suspect.name}’s alibi.`);
        for (const seat of seatsAfter(ctx, playerID)) {
          if (G.players[seat].hand.includes(suspect.id)) {
            G.players[playerID].clues.push(`${playerName(G, seat)} confirmed ${suspect.name}’s alibi (holds the card).`);
            G.players[seat].clues.push(`You showed ${suspect.name} to ${playerName(G, playerID)}.`);
            return;
          }
        }
        G.players[playerID].clues.push(`Nobody could vouch for ${suspect.name}. They are in your hand or they are the thief.`);
      },
      client: false,
    },

    inspectLedger: {
      move: ({ G, playerID, random }: Args, target: string) => {
        if (!canAct(G, playerID) || myRoom(G, playerID) !== LEDGER_ROOM) return INVALID_MOVE;
        if (target === playerID || !G.players[target]) return INVALID_MOVE;
        finishAction(G, playerID);
        G.log.push(`${playerName(G, playerID)} inspected the safe ledger against ${playerName(G, target)}.`);
        const hand = G.players[target].hand;
        if (hand.length === 0) {
          G.players[playerID].clues.push(`${playerName(G, target)} has no cards.`);
          return;
        }
        const card = hand[random.Die(hand.length) - 1];
        G.players[playerID].clues.push(`The ledger shows ${playerName(G, target)} holds ${cardName(card)}.`);
        G.players[target].clues.push(`${playerName(G, playerID)} saw ${cardName(card)} in your hand via the ledger.`);
      },
      client: false,
    },

    /** Once per game, from anywhere. Ends your turn. */
    accuse: {
      move: ({ G, playerID, events }: Args, suspect: SuspectId, hiding: HidingId) => {
        const p = G.players[playerID];
        if (p.eliminated || p.accused || G.pending || !G.envelope) return INVALID_MOVE;
        p.accused = true;
        G.log.push(`${playerName(G, playerID)} accused ${SUSPECT_BY_ID[suspect].name}, the ${HIDING_BY_ID[hiding].name}.`);
        if (G.envelope.suspect === suspect && G.envelope.hiding === hiding) {
          G.log.push(`Correct! ${playerName(G, playerID)} recovered the Lucky Star Sapphires.`);
        } else {
          p.eliminated = true;
          G.log.push(`Wrong. ${playerName(G, playerID)} is out of the running.`);
          events.endTurn();
        }
      },
      client: false,
    },

    endTurn: ({ G, events }: Args) => {
      if (G.pending) return INVALID_MOVE;
      events.endTurn();
    },
  },

  endIf: ({ G, ctx }): GameOver | undefined => {
    if (!G.envelope) return undefined;
    for (const id of ctx.playOrder) {
      const p = G.players[id];
      if (p.accused && !p.eliminated) return { winner: id, solution: G.envelope };
    }
    if (ctx.playOrder.every((id) => G.players[id].eliminated)) return { solution: G.envelope };
    return undefined;
  },

  /** Hide other players' hands and clues, and the envelope, from each player. */
  playerView: ({ G, ctx, playerID }) => {
    const players: Record<string, PlayerState> = {};
    for (const [id, p] of Object.entries(G.players)) {
      players[id] = id === playerID ? p : { ...p, hand: p.hand.map(() => 'hidden' as CardId), clues: [] };
    }
    return { ...G, players, envelope: ctx.gameover ? G.envelope : null };
  },
};
