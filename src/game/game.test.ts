import { describe, expect, it } from 'vitest';
import { Client } from 'boardgame.io/client';
import { Local } from 'boardgame.io/multiplayer';
import { CruiseCaper, type CruiseCaperState, rewardMet } from './game';
import { countMatching, distancesFrom, QUESTION_DECK, SUSPECTS, questionText, type EventId } from './data';

type C = ReturnType<typeof Client>;

/** A client that sees the whole state, with `event` forced as the opening event if given. */
function solo(numPlayers = 3, seed = 'test', event?: EventId, tweak?: (g: CruiseCaperState) => void) {
  const game = {
    ...CruiseCaper,
    seed,
    playerView: ({ G }: { G: CruiseCaperState }) => G,
    setup: (ctx: any) => {
      if (event) {
        const orig = ctx.random.Shuffle;
        let n = 0;
        ctx = { ...ctx, random: { ...ctx.random, Shuffle: (a: any[]) => {
          const out = orig(a);
          n++;
          // The 3rd shuffle is the event deck: put the chosen event on top.
          if (n === 3) return [event, ...out.filter((e: string) => e !== event)];
          return out;
        } } };
      }
      const g = CruiseCaper.setup!(ctx);
      // Tests play from seat 0.
      g.firstPos = 0;
      g.eventBy = '0';
      if (g.task) g.task.player = '0';
      tweak?.(g);
      return g;
    },
  };
  const client = Client({ game, numPlayers });
  client.start();
  return client;
}

const G = (c: C) => c.getState()!.G as CruiseCaperState;
const ctxOf = (c: C) => c.getState()!.ctx;

describe('ship layout', () => {
  it('lift reaches Upper to Lower in one step, stairs take two', () => {
    const d = distancesFrom('suite');
    expect(d.crew).toBe(1);
    expect(distancesFrom('ballroom').galley).toBe(2);
    expect(Object.keys(d)).toHaveLength(17);
  });
});

describe('cards', () => {
  it('has 13 characters and 30 question cards', () => {
    expect(SUSPECTS).toHaveLength(13);
    expect(QUESTION_DECK).toHaveLength(30);
  });

  it('counts the ship’s cats as male and female, crew, with no age', () => {
    expect(countMatching(['ashworth', 'whitcombe', 'cats'], ['female'])).toBe(2);
    expect(countMatching(['ashworth', 'whitcombe', 'cats'], ['male'])).toBe(2);
    expect(countMatching(['cats'], ['crew'])).toBe(1);
    expect(countMatching(['cats'], ['kid'])).toBe(0);
    expect(countMatching(['cats', 'cobb'], ['lower'])).toBe(2);
  });

  it('twelve characters cover every age, sex and role once', () => {
    const keys = SUSPECTS.filter((s) => s.age).map((s) => `${s.age}-${s.sex[0]}-${s.role}`);
    expect(new Set(keys).size).toBe(12);
  });

  it('words questions', () => {
    expect(questionText(['female', 'crew'], false)).toBe('Do you hold any female crew?');
    expect(questionText(['senior'], true)).toBe('How many senior characters do you hold?');
  });
});

describe('setup', () => {
  it('seals 1 thief and deals the rest; 3 thieves with two players', () => {
    const sizes: Record<number, number[]> = { 2: [5, 5], 3: [4, 4, 4], 4: [3, 3, 3, 3], 5: [3, 3, 2, 2, 2], 6: [2, 2, 2, 2, 2, 2] };
    for (const n of [2, 3, 4, 5, 6]) {
      const g = G(solo(n));
      expect(g.envelope).toHaveLength(n === 2 ? 3 : 1);
      const hands = Object.values(g.players).map((p) => p.hand);
      expect(hands.map((h) => h.length)).toEqual(sizes[n]);
      const all = [...hands.flat(), ...g.envelope!];
      expect(new Set(all).size).toBe(13);
      // 2 question cards each and 3 in the bank
      expect(Object.values(g.players).every((p) => p.questions.length === 2)).toBe(true);
      expect(g.bank).toHaveLength(3);
      expect(g.questionDeck.length + g.bank.length + 2 * n).toBe(30);
    }
  });

  it('puts every pawn in its starting room and picks a random first player', () => {
    const g = G(solo());
    expect(g.pawns.ashworth).toBe('suite');
    const firsts = new Set(['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'].map((seed) => {
      const c = Client({ game: { ...CruiseCaper, seed }, numPlayers: 4 });
      c.start();
      return c.getState()!.ctx.currentPlayer;
    }));
    expect(firsts.size).toBeGreaterThan(1);
  });
});

describe('turns', () => {
  it('spends 4 steps in total, split among any characters', () => {
    const c = solo(3, 't', 'purser');
    c.moves.move('ashworth', 'engine'); // suite -> crew (lift) -> engine: 2 steps
    expect(G(c).pawns.ashworth).toBe('engine');
    expect(G(c).stepsLeft).toBe(2);
    c.moves.move('fairfax', 'smoking'); // library -> smoking: 1 step
    c.moves.move('kingsley', 'pursers'); // smoking -> pursers: 1 step
    expect(G(c).pawns.fairfax).toBe('smoking');
    expect(G(c).pawns.kingsley).toBe('pursers');
    expect(G(c).stepsLeft).toBe(0);
    c.moves.move('mulligan', 'engine'); // no steps left
    expect(G(c).pawns.mulligan).toBe('cargo');
  });

  it('only moves through doors, following the ship board', () => {
    const d = (a: Parameters<typeof distancesFrom>[0]) => distancesFrom(a);
    // Upper rooms connect only through the Boat Deck, which wraps round the stern but not the bow.
    expect(d('suite').ballroom).toBe(3); // suite -> fore stbd -> mid stbd -> ballroom
    expect(d('suite').promenade).toBe(4);
    expect(d('boat_fs').boat_fp).toBe(2); // through the suite
    expect(d('boat_as').boat_ap).toBe(1); // round the stern
    // The Purser's Office is a dead end off the Smoking Room, where the aft stairs now land.
    expect(d('library').pursers).toBe(2);
    expect(d('pursers').cargo).toBe(2);
    expect(d('pursers').boat_ap).toBe(2);
    // The Engine Room is the Lower Deck hub: no Crew Quarters-Galley door.
    expect(d('crew').galley).toBe(2);
    const c = solo(3, 't', 'purser');
    c.moves.move('clementine', 'promenade'); // aft starboard -> promenade: 1 step
    expect(G(c).pawns.clementine).toBe('promenade');
    c.moves.move('ashworth', 'promenade'); // 4 steps round the Boat Deck, only 3 left
    expect(G(c).pawns.ashworth).toBe('suite');
    c.moves.move('pruitt', 'promenade'); // ballroom -> mid stbd -> aft stbd -> promenade: 3 steps
    expect(G(c).pawns.pruitt).toBe('promenade');
  });

  it('asks a question with question cards and answers truthfully', () => {
    const c = solo(3, 'q', 'purser');
    const g = G(c);
    const card = g.players['0'].questions.find((q) => !q.startsWith('tally'))!;
    c.moves.ask('1', [card]);
    const a = G(c).asks[0];
    expect(a.target).toBe('1');
    const n = countMatching(G(c).players['1'].hand, a.traits);
    expect(a.answer).toBe(a.tally ? n : n > 0);
    expect(G(c).players['0'].questions).not.toContain(card);
    expect(G(c).questionDiscard).toContain(card);
  });

  it('a Purser’s Tally alone is refused; with a trait it asks "how many"', () => {
    const c = solo(3, 'q', 'purser', (g) => { g.players['0'].questions = ['tally#1', 'senior#1']; });
    c.moves.ask('1', ['tally#1']);
    expect(G(c).asks).toHaveLength(0);
    c.moves.ask('1', ['tally#1', 'senior#1']);
    expect(G(c).asks[0].tally).toBe(true);
    expect(typeof G(c).asks[0].answer).toBe('number');
  });

  it('can’t question back the player who just questioned you (3+ players)', () => {
    const c = solo(3, 'q', 'purser');
    const q0 = G(c).players['0'].questions.find((q) => !q.startsWith('tally'))!;
    c.moves.ask('1', [q0]);
    c.moves.endTurn();
    const q1 = G(c).players['1'].questions.find((q) => !q.startsWith('tally'));
    c.moves.ask('0', q1 ? [q1] : []);
    expect(G(c).asks).toHaveLength(1);
    c.moves.ask('2', q1 ? [q1] : []);
    expect(G(c).asks).toHaveLength(2);
  });

  it('with no question cards, draws and plays the top non-Tally card', () => {
    const c = solo(3, 'q', 'purser', (g) => { g.players['0'].questions = []; g.questionDeck.unshift('tally#9'); });
    c.moves.ask('1', []);
    expect(G(c).asks).toHaveLength(1);
    expect(G(c).questionDiscard).toContain('tally#9');
  });

  it('safe ledger opens by moving a character into the Purser’s Office, not during Purser Called Away', () => {
    // Only after moving a character into the Purser's Office this turn.
    const c1 = solo(3, 'l', 'telegram');
    c1.moves.inspectLedger('1');
    expect(G(c1).players['0'].clues).toHaveLength(0);
    c1.moves.move('kingsley', 'pursers');
    c1.moves.inspectLedger('1');
    expect(G(c1).players['0'].clues).toHaveLength(1);
    const c3 = solo(3, 'l', 'purser');
    c3.moves.move('kingsley', 'pursers');
    c3.moves.inspectLedger('1');
    expect(G(c3).players['0'].clues).toHaveLength(0);
  });

  it('more than 5 question cards must be discarded at end of turn', () => {
    const c = solo(3, 'd', 'purser', (g) => { g.players['0'].questions = ['kid#1', 'kid#2', 'kid#3', 'adult#1', 'adult#2', 'adult#3']; });
    c.moves.endTurn();
    expect(ctxOf(c).currentPlayer).toBe('0');
    c.moves.endTurn(['kid#1']);
    expect(ctxOf(c).currentPlayer).toBe('1');
    expect(G(c).players['0'].questions).toHaveLength(5);
  });

  it('wrong accusation eliminates; right one wins', () => {
    const c = solo(3, "test", "purser");
    const thief = G(c).envelope![0];
    const wrong = SUSPECTS.find((s) => s.id !== thief)!.id;
    c.moves.accuse([wrong]);
    expect(G(c).players['0'].eliminated).toBe(true);
    expect(ctxOf(c).currentPlayer).toBe('1');
    c.moves.accuse([thief]);
    expect(ctxOf(c).gameover).toEqual({ winner: '1', solution: [thief] });
  });

  it('two players must name all three thieves', () => {
    const c = solo(2, "test", "purser");
    const env = G(c).envelope!;
    c.moves.accuse([env[0]]);
    expect(G(c).players['0'].accused).toBe(false);
    c.moves.accuse([...env].reverse());
    expect(ctxOf(c).gameover?.winner).toBe('0');
  });

  it('last detective standing wins', () => {
    const c = solo(2, "test", "purser");
    const env = G(c).envelope!;
    const wrong = SUSPECTS.find((s) => !env.includes(s.id))!.id;
    c.moves.accuse([env[0], env[1], wrong]);
    expect(ctxOf(c).gameover?.winner).toBe('1');
  });
});

describe('events', () => {
  it('a new event is turned up each round', () => {
    const c = solo(3, 'r', 'purser');
    expect(G(c).event).toBe('purser');
    c.moves.endTurn();
    c.moves.endTurn();
    c.moves.endTurn();
    expect(G(c).round).toBe(2);
    expect(G(c).event).not.toBe('purser');
  });

  it('Power Cut: lift out, Lower Deck pawns stuck, moving onto the Main Deck earns a card', () => {
    const c = solo(3, 'p', 'powercut');
    c.moves.move('cobb', 'library'); // Lower Deck pawns can't be moved
    expect(G(c).pawns.cobb).toBe('galley');
    c.moves.move('fairfax', 'smoking'); // moving within the Main Deck doesn't count
    expect(rewardMet(G(c))).toBe(false);
    c.moves.move('pruitt', 'library'); // ballroom -> library (stairs)
    expect(rewardMet(G(c))).toBe(true);
    expect(G(c).stepsLeft).toBe(2);
    const before = G(c).players['0'].questions.length;
    c.moves.collect(0);
    expect(G(c).players['0'].questions).toHaveLength(before + 1);
    expect(G(c).bank).toHaveLength(2);
    c.moves.endTurn();
    expect(G(c).bank).toHaveLength(3);
    const c2 = solo(3, 'p', 'powercut');
    c2.moves.move('ashworth', 'bridge'); // the lift is out: the long way round is 5 steps
    expect(G(c2).pawns.ashworth).toBe('suite');
  });

  it('Stairwell Crowd: stairs closed, riding the lift earns a card', () => {
    const c = solo(3, 's', 'stairwell');
    c.moves.move('kingsley', 'pursers');
    expect(rewardMet(G(c))).toBe(false);
    c.moves.move('pruitt', 'library'); // stairs closed: the way round by lift is 5 steps
    expect(G(c).pawns.pruitt).toBe('ballroom');
    c.moves.move('ashworth', 'crew'); // one lift ride
    expect(G(c).stepsLeft).toBe(2);
    expect(rewardMet(G(c))).toBe(true);
  });

  it('Dance Floor Fire Drill sends every pawn on the Main Deck to the Ballroom', () => {
    const c = solo(3, 'f', 'firedrill');
    for (const id of ['whitcombe', 'hale', 'kingsley', 'fairfax'] as const) expect(G(c).pawns[id]).toBe('ballroom');
    expect(G(c).pawns.orourke).toBe('engine');
    c.moves.move('fairfax', 'library'); // off the Upper Deck
    expect(rewardMet(G(c))).toBe(true);
  });

  it('Lost Passenger List and Captain’s Inspection reward moving in with a passenger or crew member', () => {
    const c = solo(3, 'x', 'lostlist');
    c.moves.swapPawns('pruitt', 'pruitt'); // a pawn can't swap with itself
    c.moves.swapPawns('mulligan', 'orourke');
    c.moves.move('fairfax', 'smoking'); // Kingsley, a passenger, is already there
    expect(rewardMet(G(c))).toBe(true);
    const c2 = solo(3, 'i', 'inspection', (g) => { g.task = null; });
    c2.moves.move('kingsley', 'library'); // Fairfax is a passenger
    expect(rewardMet(G(c2))).toBe(false);
    c2.moves.move('kingsley', 'bridge'); // Whitcombe is crew
    expect(rewardMet(G(c2))).toBe(true);
  });

  it('Lost Passenger List: first player swaps two pawns before moving', () => {
    const c = solo(3, 'x', 'lostlist');
    c.moves.move('ashworth', 'ballroom');
    expect(G(c).pawns.ashworth).toBe('suite');
    c.moves.swapPawns('ashworth', 'orourke');
    expect(G(c).pawns.ashworth).toBe('engine');
    expect(G(c).pawns.orourke).toBe('suite');
  });

  it('Captain’s Inspection: the named player shows a card face up', async () => {
    const c = solo(3, 'i', 'inspection');
    c.moves.inspect('1');
    const g = G(c);
    if (g.task?.kind === 'inspectCard') {
      c.updatePlayerID('1');
      c.moves.showFaceUp(g.players['1'].hand[0]);
      c.updatePlayerID('0');
    }
    expect(G(c).faceUp).toHaveLength(1);
    expect(G(c).task).toBeNull();
  });
});

describe('hidden information', () => {
  it('hides the envelope, other hands and question cards', async () => {
    const multiplayer = Local();
    const p0 = Client({ game: CruiseCaper, numPlayers: 3, playerID: '0', matchID: 'm', multiplayer });
    p0.start();
    await new Promise((r) => setTimeout(r, 10));
    const g0 = p0.getState()!.G as CruiseCaperState;
    expect(g0.envelope).toBeNull();
    expect(g0.players['0'].hand.every((c) => (c as string) !== 'hidden')).toBe(true);
    expect(g0.players['1'].hand.every((c) => (c as string) === 'hidden')).toBe(true);
    expect(g0.players['1'].questions.every((c) => c === 'hidden')).toBe(true);
  });

  it('Rough Seas: only 2 steps, the Lower Deck earns a card', () => {
    const c = solo(3, 'r', 'roughseas');
    expect(G(c).stepsLeft).toBe(2);
    c.moves.move('ashworth', 'crew'); // one lift ride
    expect(rewardMet(G(c))).toBe(true);
    c.moves.move('cobb', 'engine'); // only 1 step left; already used
  });

  it('Midnight Buffet sends every pawn on the Lower Deck to the Galley', () => {
    const g = G(solo(3, 'b', 'buffet'));
    for (const id of ['orourke', 'mulligan', 'pickering', 'cobb', 'cats'] as const) expect(g.pawns[id]).toBe('galley');
    expect(g.pawns.ashworth).toBe('suite');
  });

  it('Wireless Telegram: the first player may ask one extra question', () => {
    const c = solo(3, 'w', 'telegram', (g) => { g.players['0'].questions = ['kid#1', 'adult#1', 'senior#1']; });
    c.moves.move('ashworth', 'bridge');
    expect(rewardMet(G(c))).toBe(true);
    c.moves.ask('1', ['kid#1']);
    c.moves.ask('1', ['adult#1']);
    c.moves.ask('1', ['senior#1']); // no third question
    expect(G(c).asks).toHaveLength(2);
    expect(G(c).players['0'].questions).toEqual(['senior#1']);
  });
});
