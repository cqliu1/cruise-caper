import type { Game, Ctx } from 'boardgame.io';
import { INVALID_MOVE } from 'boardgame.io/core';
import {
  type EventId, type QCard, type RoomId, type SuspectId, type Trait,
  SUSPECTS, SUSPECT_BY_ID, EVENTS, EVENT_BY_ID, ROOM_BY_ID, QUESTION_DECK, QUESTION_BY_KIND,
  LEDGER_ROOM, STEPS_PER_TURN, BANK_SIZE, MAX_QUESTIONS,
  countMatching, qKind, questionText, routesFrom,
} from './data';

export interface PlayerState {
  /** Character cards. None of them is a thief. */
  hand: SuspectId[];
  questions: QCard[];
  eliminated: boolean;
  accused: boolean;
  /** Whom this player questioned on their last turn. They can't be questioned back by that player right away. */
  lastAsked: string | null;
  /** Cards seen privately through the safe ledger. */
  clues: string[];
}

export interface AskRecord {
  asker: string;
  target: string;
  traits: Trait[];
  tally: boolean;
  answer: number | boolean;
}

/** A choice someone has to make before play goes on. */
export type Task =
  | { kind: 'swap'; player: string } // Lost Passenger List
  | { kind: 'inspectTarget'; player: string } // Captain's Inspection: pick a player
  | { kind: 'inspectCard'; player: string; asker: string } // that player picks a card
  | { kind: 'discard'; player: string }; // more than 5 question cards at end of turn

export interface CruiseCaperState {
  players: Record<string, PlayerState>;
  /** Where all 13 pawns are. */
  pawns: Record<SuspectId, RoomId>;
  /** The sealed envelope: 1 thief, or 3 in a two-player game. Hidden until the game ends. */
  envelope: SuspectId[] | null;
  thiefCount: number;
  questionDeck: QCard[];
  bank: QCard[];
  questionDiscard: QCard[];
  eventDeck: EventId[];
  event: EventId;
  /** Who turned up the current event (the round's first player). */
  eventBy: string;
  /** Wireless Telegram: the first player may still ask one extra question this turn. */
  extraAsk: boolean;
  round: number;
  lastPos: number;
  /** Play-order position of the first player, chosen at random. */
  firstPos: number;
  /** Power Cut: pawns that were on the Lower Deck when it was turned up can't be moved. */
  frozen: SuspectId[];
  // This turn
  stepsLeft: number;
  /** One of this turn's moves met the event's reward. */
  earned: boolean;
  /** A character was moved into the Purser's Office this turn, so the safe ledger is open. */
  movedIntoLedger: boolean;
  collected: boolean;
  investigated: boolean;
  task: Task | null;
  /** Character cards shown face up to everyone (Captain's Inspection). */
  faceUp: { card: SuspectId; by: string }[];
  asks: AskRecord[];
  log: string[];
}

export interface GameOver {
  winner?: string;
  solution: SuspectId[];
}

type Args = { G: CruiseCaperState; ctx: Ctx; playerID: string; events: any; random: any };

/** Players own no pawn: they are simply Player 1, Player 2 and so on. */
export const playerName = (id: string) => `Player ${Number(id) + 1}`;

export function moveRules(G: CruiseCaperState) {
  return { noStairs: G.event === 'stairwell', noLift: G.event === 'powercut' };
}

/** Would moving `pawn` from `from` to `to` (riding the lift or not) meet the current event's reward? */
export function moveEarns(G: CruiseCaperState, pawn: SuspectId, from: RoomId, to: RoomId, lift: boolean): boolean {
  const fromDeck = ROOM_BY_ID[from].deck;
  const deck = ROOM_BY_ID[to].deck;
  const already = SUSPECTS.filter((s) => s.id !== pawn && G.pawns[s.id] === to);
  switch (G.event) {
    case 'powercut': return deck === 'main' && fromDeck !== 'main';
    case 'purser': return to === 'library' || to === 'smoking';
    case 'firedrill': return fromDeck === 'upper' && deck !== 'upper';
    case 'stairwell': return lift;
    case 'lostlist': return already.some((s) => s.role === 'passenger');
    case 'inspection': return already.some((s) => s.role === 'crew');
    case 'roughseas': return deck === 'lower' && fromDeck !== 'lower';
    case 'buffet': return to === 'galley';
    case 'telegram': return to === 'bridge';
  }
}

/** Has one of this turn's moves met the event's reward? */
export const rewardMet = (G: CruiseCaperState) => G.earned;

/** The safe ledger: only after moving a character into the Purser's Office this turn. */
export const ledgerOpen = (G: CruiseCaperState) => G.movedIntoLedger && G.event !== 'purser';

/** Characters the current player may move now. */
export const movable = (G: CruiseCaperState) => SUSPECTS.map((s) => s.id).filter((id) => !G.frozen.includes(id));

/** Players `asker` may question now. */
export function askable(G: CruiseCaperState, ctx: Ctx, asker: string): string[] {
  return ctx.playOrder.filter((id) => {
    if (id === asker) return false;
    if (ctx.numPlayers > 2 && G.players[id].lastAsked === asker) return false;
    return true;
  });
}

function drawQuestion(G: CruiseCaperState, random: any): QCard | undefined {
  if (G.questionDeck.length === 0 && G.questionDiscard.length > 0) {
    G.questionDeck = random.Shuffle(G.questionDiscard);
    G.questionDiscard = [];
  }
  return G.questionDeck.shift();
}

function refillBank(G: CruiseCaperState, random: any) {
  while (G.bank.length < BANK_SIZE) {
    const c = drawQuestion(G, random);
    if (!c) break;
    G.bank.push(c);
  }
}


/** Turn up the next event and apply its effect. */
function turnUpEvent(G: CruiseCaperState, ctx: Ctx, random: any, first: string) {
  if (G.eventDeck.length === 0) G.eventDeck = random.Shuffle(EVENTS.map((e) => e.id));
  G.event = G.eventDeck.shift()!;
  G.eventBy = first;
  G.frozen = [];
  const e = EVENT_BY_ID[G.event];
  G.log.push(`New event: ${e.name}. ${e.effect} Reward: take a question card if you move a character ${e.reward}.`);
  switch (G.event) {
    case 'powercut':
      G.frozen = SUSPECTS.map((s) => s.id).filter((id) => ROOM_BY_ID[G.pawns[id]].deck === 'lower');
      break;
    case 'firedrill':
      for (const s of SUSPECTS) if (ROOM_BY_ID[G.pawns[s.id]].deck === 'main') G.pawns[s.id] = 'ballroom';
      break;
    case 'lostlist':
      G.task = { kind: 'swap', player: first };
      break;
    case 'inspection':
      G.task = { kind: 'inspectTarget', player: first };
      break;
    case 'buffet':
      for (const s of SUSPECTS) if (ROOM_BY_ID[G.pawns[s.id]].deck === 'lower') G.pawns[s.id] = 'galley';
      break;
  }
}

function showFaceUp(G: CruiseCaperState, seat: string, card: SuspectId) {
  G.faceUp.push({ card, by: seat });
  G.log.push(`${playerName(seat)} placed ${SUSPECT_BY_ID[card].name} face up. They are not the thief.`);
}

/** Captain's Inspection: the named player shows one card that isn't already face up. */
function startInspection(G: CruiseCaperState, events: any, asker: string, target: string) {
  const options = G.players[target].hand.filter((c) => !G.faceUp.some((f) => f.card === c));
  if (options.length === 0) {
    G.log.push(`${playerName(target)} has no card left to show.`);
    G.task = null;
  } else if (options.length === 1) {
    showFaceUp(G, target, options[0]);
    G.task = null;
  } else {
    G.task = { kind: 'inspectCard', player: target, asker };
    events.setActivePlayers({ value: { [target]: 'inspect' } });
  }
}

function beginTurn(G: CruiseCaperState, ctx: Ctx) {
  G.stepsLeft = G.event === 'roughseas' ? 2 : STEPS_PER_TURN;
  G.extraAsk = G.event === 'telegram' && ctx.currentPlayer === G.eventBy;
  G.earned = false;
  G.movedIntoLedger = false;
  G.collected = false;
  G.investigated = false;
}

const busy = (G: CruiseCaperState) => G.task !== null;

export const CruiseCaper: Game<CruiseCaperState> = {
  name: 'cruise-caper',
  minPlayers: 2,
  maxPlayers: 6,

  setup: ({ ctx, random }) => {
    const thiefCount = ctx.numPlayers === 2 ? 3 : 1;
    const cards = random.Shuffle(SUSPECTS.map((s) => s.id));
    const envelope = cards.slice(0, thiefCount);
    const rest = cards.slice(thiefCount);

    const players: Record<string, PlayerState> = {};
    ctx.playOrder.forEach((id) => {
      players[id] = {
        hand: [],
        questions: [],
        eliminated: false,
        accused: false,
        lastAsked: null,
        clues: [],
      };
    });
    rest.forEach((card, i) => players[ctx.playOrder[i % ctx.numPlayers]].hand.push(card));

    const questionDeck: QCard[] = random.Shuffle([...QUESTION_DECK]);
    for (let k = 0; k < 2; k++) for (const id of ctx.playOrder) players[id].questions.push(questionDeck.shift()!);
    const bank = questionDeck.splice(0, BANK_SIZE);

    const G: CruiseCaperState = {
      players,
      pawns: Object.fromEntries(SUSPECTS.map((s) => [s.id, s.start])) as Record<SuspectId, RoomId>,
      envelope,
      thiefCount,
      questionDeck,
      bank,
      questionDiscard: [],
      eventDeck: random.Shuffle(EVENTS.map((e) => e.id)),
      event: 'powercut',
      eventBy: '0',
      extraAsk: false,
      round: 1,
      lastPos: -1,
      firstPos: random.Die(ctx.numPlayers) - 1,
      frozen: [],
      stepsLeft: STEPS_PER_TURN,
      earned: false,
      movedIntoLedger: false,
      collected: false,
      investigated: false,
      task: null,
      faceUp: [],
      asks: [],
      log: [
        thiefCount === 1
          ? 'The Lucky Star Sapphires are gone from the purser’s safe. One thief is sealed in the envelope.'
          : 'The Lucky Star Sapphires are gone from the purser’s safe. Three thieves worked together, and all three are sealed in the envelope.',
      ],
    };
    turnUpEvent(G, ctx, random, ctx.playOrder[G.firstPos]);
    return G;
  },

  turn: {
    onBegin: ({ G, ctx, random }) => {
      // A new round starts when play comes round past the first player's seat: they turn up a new event.
      const rel = (pos: number) => (pos - G.firstPos + ctx.numPlayers) % ctx.numPlayers;
      if (G.lastPos >= 0 && rel(ctx.playOrderPos) <= rel(G.lastPos)) {
        G.round += 1;
        turnUpEvent(G, ctx, random, ctx.currentPlayer);
      }
      G.lastPos = ctx.playOrderPos;
      G.players[ctx.currentPlayer].lastAsked = null;
      beginTurn(G, ctx);
    },
    order: {
      first: ({ G }) => G.firstPos,
      next: ({ G, ctx }) => {
        for (let k = 1; k <= ctx.numPlayers; k++) {
          const pos = (ctx.playOrderPos + k) % ctx.numPlayers;
          if (!G.players[ctx.playOrder[pos]].eliminated) return pos;
        }
        return undefined;
      },
    },
    stages: {
      inspect: {
        moves: {
          /** Captain's Inspection: show one of your character cards face up to everyone. */
          showFaceUp: {
            move: ({ G, playerID, events }: Args, card: SuspectId) => {
              const t = G.task;
              if (!t || t.kind !== 'inspectCard' || t.player !== playerID) return INVALID_MOVE;
              if (!G.players[playerID].hand.includes(card) || G.faceUp.some((f) => f.card === card)) return INVALID_MOVE;
              showFaceUp(G, playerID, card);
              G.task = null;
              events.endStage();
            },
            client: false,
          },
        },
      },
    },
  },

  moves: {
    /** Lost Passenger List: the first player swaps two pawns. */
    swapPawns: {
      move: ({ G, playerID }: Args, a: SuspectId, b: SuspectId) => {
        if (G.task?.kind !== 'swap' || G.task.player !== playerID || a === b) return INVALID_MOVE;
        if (!SUSPECT_BY_ID[a] || !SUSPECT_BY_ID[b]) return INVALID_MOVE;
        [G.pawns[a], G.pawns[b]] = [G.pawns[b], G.pawns[a]];
        G.log.push(`${playerName(playerID)} swapped ${SUSPECT_BY_ID[a].name} and ${SUSPECT_BY_ID[b].name}.`);
        G.task = null;
      },
      client: false,
    },

    /** Captain's Inspection: the first player names a player. */
    inspect: {
      move: ({ G, playerID, events }: Args, target: string) => {
        if (G.task?.kind !== 'inspectTarget' || G.task.player !== playerID) return INVALID_MOVE;
        if (target === playerID || !G.players[target]) return INVALID_MOVE;
        G.log.push(`${playerName(playerID)} called ${playerName(target)} for inspection.`);
        startInspection(G, events, playerID, target);
      },
      client: false,
    },

    /** Spend steps moving any character to a room it can reach. Call again to move more characters. */
    move: ({ G, playerID }: Args, pawn: SuspectId, to: RoomId) => {
      const p = G.players[playerID];
      if (p.eliminated || busy(G) || G.collected || G.investigated) return INVALID_MOVE;
      if (!SUSPECT_BY_ID[pawn] || G.frozen.includes(pawn)) return INVALID_MOVE;
      const from = G.pawns[pawn];
      const route = routesFrom(from, moveRules(G))[to];
      if (!route || route.steps === 0 || route.steps > G.stepsLeft) return INVALID_MOVE;
      if (moveEarns(G, pawn, from, to, route.lift)) G.earned = true;
      if (to === LEDGER_ROOM) G.movedIntoLedger = true;
      G.stepsLeft -= route.steps;
      G.pawns[pawn] = to;
      G.log.push(`${playerName(playerID)} moved ${SUSPECT_BY_ID[pawn].name} to the ${ROOM_BY_ID[to].name}.`);
    },

    /** Take a question card from the bank (index) or the deck ('deck') if your move met the event's reward. */
    collect: {
      move: ({ G, playerID, random }: Args, from: number | 'deck') => {
        if (G.players[playerID].eliminated || busy(G) || G.collected || G.investigated || !rewardMet(G)) return INVALID_MOVE;
        let card: QCard | undefined;
        if (from === 'deck') card = drawQuestion(G, random);
        else card = G.bank.splice(from, 1)[0];
        if (!card) return INVALID_MOVE;
        G.players[playerID].questions.push(card);
        G.collected = true;
        G.stepsLeft = 0;
        G.log.push(`${playerName(playerID)} earned a question card${from === 'deck' ? ' from the deck' : `: ${QUESTION_BY_KIND[qKind(card)].name}`}.`);
      },
      client: false,
    },

    /**
     * Ask one player one question with the question cards you play.
     * With no question cards, pass an empty list: the top card of the deck is drawn and played for you.
     */
    ask: {
      move: ({ G, ctx, playerID, random }: Args, target: string, cards: QCard[]) => {
        const me = G.players[playerID];
        if (me.eliminated || busy(G) || (G.investigated && !G.extraAsk)) return INVALID_MOVE;
        if (!askable(G, ctx, playerID).includes(target)) return INVALID_MOVE;
        let played = cards;
        if (played.length === 0) {
          if (me.questions.length > 0) return INVALID_MOVE;
          let c = drawQuestion(G, random);
          while (c && qKind(c) === 'tally') {
            G.questionDiscard.push(c);
            c = drawQuestion(G, random);
          }
          if (!c) return INVALID_MOVE;
          played = [c];
        } else {
          if (new Set(played).size !== played.length || !played.every((c) => me.questions.includes(c))) return INVALID_MOVE;
        }
        const tally = played.some((c) => qKind(c) === 'tally');
        const traits = [...new Set(played.map(qKind).filter((k) => k !== 'tally'))] as Trait[];
        if (traits.length === 0) return INVALID_MOVE; // a Tally can't be played alone

        const n = countMatching(G.players[target].hand, traits);
        const answer = tally ? n : n > 0;
        G.asks.push({ asker: playerID, target, traits, tally, answer });
        G.log.push(`${playerName(playerID)} asked ${playerName(target)}: “${questionText(traits, tally)}” ${tally ? n : n > 0 ? 'Yes.' : 'No.'}`);
        me.questions = me.questions.filter((c) => !played.includes(c));
        G.questionDiscard.push(...played);
        me.lastAsked = target;
        if (G.investigated) G.extraAsk = false; // the Wireless Telegram's extra question is used up
        G.investigated = true;
        G.collected = true;
        G.stepsLeft = 0;
      },
      client: false,
    },

    /** Instead of asking: in the Purser's Office, look at a random card from another player's hand. */
    inspectLedger: {
      move: ({ G, playerID, random }: Args, target: string) => {
        if (G.players[playerID].eliminated || busy(G) || G.investigated || !ledgerOpen(G)) return INVALID_MOVE;
        if (target === playerID || !G.players[target]) return INVALID_MOVE;
        G.investigated = true;
        G.collected = true;
        G.stepsLeft = 0;
        G.log.push(`${playerName(playerID)} inspected the safe ledger against ${playerName(target)}.`);
        const hand = G.players[target].hand;
        if (hand.length === 0) {
          G.players[playerID].clues.push(`${playerName(target)} has no cards.`);
          return;
        }
        const card = hand[random.Die(hand.length) - 1];
        G.players[playerID].clues.push(`The ledger shows ${playerName(target)} holds ${SUSPECT_BY_ID[card].name}.`);
        G.players[target].clues.push(`${playerName(playerID)} saw ${SUSPECT_BY_ID[card].name} in your hand via the ledger.`);
      },
      client: false,
    },

    /** Once per game: name the thief (all three with two players). */
    accuse: {
      move: ({ G, playerID, events }: Args, names: SuspectId[]) => {
        const p = G.players[playerID];
        if (p.eliminated || p.accused || busy(G) || !G.envelope) return INVALID_MOVE;
        if (names.length !== G.thiefCount || new Set(names).size !== names.length) return INVALID_MOVE;
        p.accused = true;
        G.log.push(`${playerName(playerID)} accused ${names.map((n) => SUSPECT_BY_ID[n].name).join(', ')}.`);
        const right = names.every((n) => G.envelope!.includes(n));
        if (right) {
          G.log.push(`Correct! ${playerName(playerID)} caught the ${G.thiefCount === 1 ? 'thief' : 'thieves'} and recovered the Lucky Star Sapphires.`);
        } else {
          p.eliminated = true;
          G.log.push(`Wrong. ${playerName(playerID)} is out of the running.`);
          events.endTurn();
        }
      },
      client: false,
    },

    /** End your turn. With more than 5 question cards, name the ones to discard. */
    endTurn: {
      move: ({ G, playerID, events, random }: Args, discard: QCard[] = []) => {
        if (busy(G)) return INVALID_MOVE;
        const me = G.players[playerID];
        const extra = me.questions.length - MAX_QUESTIONS;
        if (extra > 0) {
          if (discard.length !== extra || !discard.every((c) => me.questions.includes(c))) return INVALID_MOVE;
          me.questions = me.questions.filter((c) => !discard.includes(c));
          G.questionDiscard.push(...discard);
        }
        refillBank(G, random);
        events.endTurn();
      },
      client: false,
    },
  },

  endIf: ({ G, ctx }): GameOver | undefined => {
    if (!G.envelope) return undefined;
    for (const id of ctx.playOrder) {
      const p = G.players[id];
      if (p.accused && !p.eliminated) return { winner: id, solution: G.envelope };
    }
    const standing = ctx.playOrder.filter((id) => !G.players[id].eliminated);
    if (standing.length === 0) return { solution: G.envelope };
    if (standing.length === 1 && ctx.numPlayers > 1 && ctx.playOrder.some((id) => G.players[id].eliminated)) {
      return { winner: standing[0], solution: G.envelope };
    }
    return undefined;
  },

  /** Hide other players' hands, question cards and clues, the decks and the envelope. */
  playerView: ({ G, ctx, playerID }) => {
    const players: Record<string, PlayerState> = {};
    for (const [id, p] of Object.entries(G.players)) {
      players[id] =
        id === playerID
          ? p
          : { ...p, hand: p.hand.map((c) => (G.faceUp.some((f) => f.card === c) ? c : ('hidden' as SuspectId))), questions: p.questions.map(() => 'hidden'), clues: [] };
    }
    return {
      ...G,
      players,
      envelope: ctx.gameover ? G.envelope : null,
      questionDeck: G.questionDeck.map(() => 'hidden'),
      eventDeck: G.eventDeck.map(() => 'powercut' as EventId),
    };
  },
};
