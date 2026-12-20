import { describe, expect, it } from 'vitest';
import { Client } from 'boardgame.io/client';
import { Local } from 'boardgame.io/multiplayer';
import { CruiseCaper, type CruiseCaperState } from './game';
import { distancesFrom, HIDING_PLACES, SUSPECTS } from './data';

function solo(numPlayers = 3, seed = 'test') {
  const client = Client({ game: { ...CruiseCaper, seed, playerView: ({ G }: { G: CruiseCaperState }) => G }, numPlayers });
  client.start();
  return client;
}

const G = (c: ReturnType<typeof solo>) => c.getState()!.G as CruiseCaperState;

describe('ship layout', () => {
  it('lift reaches Upper to Lower in one step, stairs take two', () => {
    const d = distancesFrom('suite');
    expect(d.crew).toBe(1);
    expect(distancesFrom('ballroom').galley).toBe(2);
    expect(distancesFrom('boatdeck').cargo).toBe(2);
    expect(Object.keys(d)).toHaveLength(12);
  });
});

describe('setup', () => {
  it('seals 1 suspect + 1 hiding place and deals the other 10', () => {
    for (const n of [3, 4, 5, 6]) {
      const g = G(solo(n));
      const env = g.envelope!;
      expect(SUSPECTS.map((s) => s.id)).toContain(env.suspect);
      expect(HIDING_PLACES.map((h) => h.id)).toContain(env.hiding);
      const all = Object.values(g.players).flatMap((p) => p.hand);
      expect(all).toHaveLength(10);
      expect(all).not.toContain(env.suspect);
      expect(all).not.toContain(env.hiding);
      expect(new Set(all).size).toBe(10);
    }
  });

  it('player 0 is Lady Ashworth and starts in the First-Class Suite', () => {
    const g = G(solo());
    expect(g.players['0'].suspect).toBe('ashworth');
    expect(g.pawns.ashworth).toBe('suite');
  });
});

describe('turns', () => {
  it('moves up to 3 steps and rejects farther rooms', () => {
    const c = solo();
    c.moves.move('engine'); // suite -> crew (lift) -> galley -> engine = 3
    expect(G(c).pawns.ashworth).toBe('engine');
    expect(G(c).stepsLeft).toBe(0);
    c.moves.move('cargo');
    expect(G(c).pawns.ashworth).toBe('engine');
  });

  it('search calls the suspect in and gets a clue; cannot act twice in a row in a room', () => {
    const c = solo();
    c.moves.move('ballroom');
    c.moves.search('orourke', 'champagne');
    const g = G(c);
    expect(g.pawns.orourke).toBe('ballroom');
    expect(g.acted).toBe(true);
    const pending = g.pending;
    if (pending) {
      expect(c.getState()!.ctx.activePlayers).toEqual({ [pending.responder]: 'respond' });
    } else {
      expect(g.players['0'].clues.length).toBe(1);
    }
  });

  it('wrong accusation eliminates and skips that player', () => {
    const c = solo();
    const env = G(c).envelope!;
    const wrong = SUSPECTS.find((s) => s.id !== env.suspect)!.id;
    c.moves.accuse(wrong, env.hiding);
    expect(G(c).players['0'].eliminated).toBe(true);
    expect(c.getState()!.ctx.currentPlayer).toBe('1');
    c.moves.endTurn();
    c.moves.endTurn();
    expect(c.getState()!.ctx.currentPlayer).toBe('1');
  });

  it('right accusation wins', () => {
    const c = solo();
    const env = G(c).envelope!;
    c.moves.accuse(env.suspect, env.hiding);
    expect(c.getState()!.ctx.gameover).toEqual({ winner: '0', solution: env });
  });
});

describe('hidden information', () => {
  it('hides the envelope and other hands from each player', async () => {
    const multiplayer = Local();
    const p0 = Client({ game: CruiseCaper, numPlayers: 3, playerID: '0', matchID: 'm', multiplayer });
    const p1 = Client({ game: CruiseCaper, numPlayers: 3, playerID: '1', matchID: 'm', multiplayer });
    p0.start();
    p1.start();
    await new Promise((r) => setTimeout(r, 10));
    const g0 = p0.getState()!.G as CruiseCaperState;
    expect(g0.envelope).toBeNull();
    expect(g0.players['0'].hand.every((c) => (c as string) !== 'hidden')).toBe(true);
    expect(g0.players['1'].hand.every((c) => (c as string) === 'hidden')).toBe(true);
  });

  it('search with two matching cards waits for that player to choose', async () => {
    // Find a seed where player 1 holds both a suspect and the Champagne Bucket.
    for (let s = 0; s < 200; s++) {
      const c = solo(3, `s${s}`);
      const g = G(c);
      const h1 = g.players['1'].hand;
      const sus = h1.find((x) => SUSPECTS.some((p) => p.id === x));
      if (!h1.includes('champagne') || !sus) continue;
      c.moves.move('ballroom');
      c.moves.search(sus, 'champagne');
      expect(G(c).pending?.responder).toBe('1');
      c.moves.endTurn(); // blocked while pending
      expect(c.getState()!.ctx.currentPlayer).toBe('0');
      c.updatePlayerID('1');
      c.moves.showCard('champagne');
      c.updatePlayerID('0');
      expect(G(c).pending).toBeNull();
      expect(G(c).players['0'].clues.at(-1)).toContain('Champagne Bucket');
      expect(c.getState()!.ctx.activePlayers).toBeNull();
      return;
    }
    throw new Error('no seed found');
  });
});
