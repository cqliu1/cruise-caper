// Characters, question cards, events and ship layout for Cruise Caper, from the rulebook.

export type DeckId = 'upper' | 'main' | 'lower';

export interface Deck {
  id: DeckId;
  name: string;
  level: number; // 2 = top
}

export const DECKS: Deck[] = [
  { id: 'upper', name: 'Upper Deck', level: 2 },
  { id: 'main', name: 'Main Deck', level: 1 },
  { id: 'lower', name: 'Lower Deck', level: 0 },
];
export const DECK_BY_ID = Object.fromEntries(DECKS.map((d) => [d.id, d])) as Record<DeckId, Deck>;

export type RoomId =
  | 'suite' | 'ballroom' | 'promenade'
  | 'boat_fs' | 'boat_ms' | 'boat_as' | 'boat_fp' | 'boat_mp' | 'boat_ap'
  | 'bridge' | 'library' | 'smoking' | 'pursers'
  | 'crew' | 'galley' | 'engine' | 'cargo';

export interface Room {
  id: RoomId;
  name: string;
  /** Shorter name for labels on the 3D ship. */
  short?: string;
  deck: DeckId;
  link?: 'lift' | 'fore' | 'aft';
}

/**
 * Seventeen rooms, as on the ship board: the Boat Deck wraps around the Upper Deck in six sections,
 * fore, midships and aft on the starboard and port sides, and each section is a room of its own.
 */
export const ROOMS: Room[] = [
  { id: 'suite', name: 'First-Class Suite', deck: 'upper', link: 'lift' },
  { id: 'ballroom', name: 'Ballroom', deck: 'upper', link: 'fore' },
  { id: 'promenade', name: 'Promenade', deck: 'upper' },
  { id: 'boat_fs', name: 'Boat Deck (fore starboard)', short: 'Boat Deck · fore stbd', deck: 'upper' },
  { id: 'boat_ms', name: 'Boat Deck (midships starboard)', short: 'Boat Deck · mid stbd', deck: 'upper' },
  { id: 'boat_as', name: 'Boat Deck (aft starboard)', short: 'Boat Deck · aft stbd', deck: 'upper' },
  { id: 'boat_fp', name: 'Boat Deck (fore port)', short: 'Boat Deck · fore port', deck: 'upper' },
  { id: 'boat_mp', name: 'Boat Deck (midships port)', short: 'Boat Deck · mid port', deck: 'upper' },
  { id: 'boat_ap', name: 'Boat Deck (aft port)', short: 'Boat Deck · aft port', deck: 'upper', link: 'aft' },
  { id: 'bridge', name: "Captain's Bridge", deck: 'main', link: 'lift' },
  { id: 'library', name: 'Library', deck: 'main', link: 'fore' },
  { id: 'smoking', name: 'Smoking Room', deck: 'main', link: 'aft' },
  { id: 'pursers', name: "Purser's Office", deck: 'main' },
  { id: 'crew', name: 'Crew Quarters', deck: 'lower', link: 'lift' },
  { id: 'galley', name: 'Galley', deck: 'lower', link: 'fore' },
  { id: 'engine', name: 'Engine Room', deck: 'lower' },
  { id: 'cargo', name: 'Cargo Hold', deck: 'lower', link: 'aft' },
];

export const ROOM_BY_ID = Object.fromEntries(ROOMS.map((r) => [r.id, r])) as Record<RoomId, Room>;

export type ConnectionKind = 'walk' | 'stairs' | 'lift';
export interface Connection {
  a: RoomId;
  b: RoomId;
  kind: ConnectionKind;
}

export const CONNECTIONS: Connection[] = [
  // Upper Deck: the three rooms open only onto the Boat Deck, one door on each side.
  { a: 'suite', b: 'boat_fs', kind: 'walk' },
  { a: 'suite', b: 'boat_fp', kind: 'walk' },
  { a: 'ballroom', b: 'boat_ms', kind: 'walk' },
  { a: 'ballroom', b: 'boat_mp', kind: 'walk' },
  { a: 'promenade', b: 'boat_as', kind: 'walk' },
  { a: 'promenade', b: 'boat_ap', kind: 'walk' },
  // Boat Deck sections next to each other are one step apart; it wraps round the stern, not the bow.
  { a: 'boat_fs', b: 'boat_ms', kind: 'walk' },
  { a: 'boat_ms', b: 'boat_as', kind: 'walk' },
  { a: 'boat_as', b: 'boat_ap', kind: 'walk' },
  { a: 'boat_ap', b: 'boat_mp', kind: 'walk' },
  { a: 'boat_mp', b: 'boat_fp', kind: 'walk' },
  // Main Deck: the Purser's Office is a dead end off the Smoking Room; the Library has no door into it.
  { a: 'bridge', b: 'library', kind: 'walk' },
  { a: 'library', b: 'smoking', kind: 'walk' },
  { a: 'smoking', b: 'pursers', kind: 'walk' },
  // Lower Deck: the Engine Room is the hub.
  { a: 'crew', b: 'engine', kind: 'walk' },
  { a: 'galley', b: 'engine', kind: 'walk' },
  { a: 'engine', b: 'cargo', kind: 'walk' },
  // Fore stairs: one deck per flight
  { a: 'ballroom', b: 'library', kind: 'stairs' },
  { a: 'library', b: 'galley', kind: 'stairs' },
  // Aft stairs
  { a: 'boat_ap', b: 'smoking', kind: 'stairs' },
  { a: 'smoking', b: 'cargo', kind: 'stairs' },
  // Lift: any other deck in one ride
  { a: 'suite', b: 'bridge', kind: 'lift' },
  { a: 'bridge', b: 'crew', kind: 'lift' },
  { a: 'suite', b: 'crew', kind: 'lift' },
];

export type SuspectId =
  | 'ashworth' | 'whitcombe' | 'delacroix' | 'orourke' | 'hale' | 'mulligan'
  | 'clementine' | 'pickering' | 'cobb' | 'kingsley' | 'pruitt' | 'fairfax' | 'cats';

export type Age = 'kid' | 'adult' | 'senior';
export type Sex = 'female' | 'male';
export type Role = 'crew' | 'passenger';

export interface Suspect {
  id: SuspectId;
  name: string;
  title: string;
  start: RoomId;
  /** Short bio shown on the card. */
  bio: string;
  color: string;
  /** The ship's cats have no age. */
  age: Age | null;
  /** The ship's cats count as both. */
  sex: Sex[];
  role: Role;
}

/** All 13 characters, as on the cards. Players take pawns in this order, so Lady Ashworth goes first. */
export const SUSPECTS: Suspect[] = [
  { id: 'ashworth', name: 'Lady Evangeline Ashworth', title: 'Duchess', start: 'suite', bio: "Travels with 14 trunks, 3 tiaras and a lapdog named Sir Fluffington. She adores jewels.", color: '#8e3b8a', age: 'senior', sex: ['female'], role: 'passenger' },
  { id: 'whitcombe', name: 'Archibald Whitcombe', title: "Ship's Second Officer", start: 'bridge', bio: "Has never once been late, and he irons his socks. He's sure the ship would sink without him.", color: '#2f5fa8', age: 'adult', sex: ['male'], role: 'crew' },
  { id: 'delacroix', name: 'Vivienne Delacroix', title: 'Jazz Singer', start: 'promenade', bio: "The toast of Paris! She sings like a nightingale and winks at anything that sparkles.", color: '#c0392b', age: 'adult', sex: ['female'], role: 'passenger' },
  { id: 'orourke', name: "Patrick O'Rourke", title: 'Engineer', start: 'engine', bio: "Talks to the boilers like old friends and swears they hum shanties back to him.", color: '#3a7d44', age: 'senior', sex: ['male'], role: 'crew' },
  { id: 'hale', name: 'Winifred Hale', title: "Purser's Assistant", start: 'pursers', bio: "Counts every penny twice, then once more for luck. She keeps a spare key to the safe. Hmm.", color: '#e0b020', age: 'adult', sex: ['female'], role: 'crew' },
  { id: 'mulligan', name: 'Eddie Mulligan', title: 'Stowaway', start: 'cargo', bio: "Snuck aboard in a crate of oranges and still smells a bit zesty. Off to strike it rich!", color: '#7a6a58', age: 'kid', sex: ['male'], role: 'passenger' },
  { id: 'clementine', name: 'Clementine Ashworth', title: "The Duchess's Granddaughter", start: 'boat_as', bio: "Supposed to be in bed by nine. Somehow always wide awake when anything exciting happens.", color: '#e48fa0', age: 'kid', sex: ['female'], role: 'passenger' },
  { id: 'pickering', name: 'Daisy Pickering', title: 'Bellgirl', start: 'crew', bio: "Fastest bellgirl on the seas. She delivers messages, and gossip even faster.", color: '#7a4a2a', age: 'kid', sex: ['female'], role: 'crew' },
  { id: 'cobb', name: 'Freddie Cobb', title: 'Bellboy', start: 'galley', bio: "Shines shoes, juggles trays and practises his salute. Someday he'll be Captain Cobb!", color: '#c0652f', age: 'kid', sex: ['male'], role: 'crew' },
  { id: 'kingsley', name: 'Jasper Kingsley', title: 'Society Reporter', start: 'smoking', bio: "Society reporter with a notebook full of secrets. A juicy scandal would make his year.", color: '#8c6a48', age: 'adult', sex: ['male'], role: 'passenger' },
  { id: 'pruitt', name: 'Agnes Pruitt', title: 'Head Stewardess', start: 'ballroom', bio: "Spots a speck of dust across the Ballroom. Nothing goes missing on her watch... usually.", color: '#555049', age: 'senior', sex: ['female'], role: 'crew' },
  { id: 'fairfax', name: 'Colonel Reginald Fairfax', title: 'Retired Colonel', start: 'library', bio: "Monocle, moustache and 400 war stories, each one longer than the last.", color: '#8f1720', age: 'senior', sex: ['male'], role: 'passenger' },
  { id: 'cats', name: 'Port & Starboard', title: "The Ship's Cats", start: 'galley', bio: "Port is white with grey patches, Starboard has a tuxedo coat. Expert nappers. Suspicious purrs.", color: '#2a2826', age: null, sex: ['male', 'female'], role: 'crew' },
];

export const SUSPECT_BY_ID = Object.fromEntries(SUSPECTS.map((s) => [s.id, s])) as Record<SuspectId, Suspect>;

export function traitLine(s: Suspect): string {
  const age = s.age ? s.age[0].toUpperCase() + s.age.slice(1) : 'No age';
  const sex = s.sex.length === 2 ? 'Male & Female' : s.sex[0] === 'male' ? 'Male' : 'Female';
  return `${age} · ${sex} · ${s.role === 'crew' ? 'Crew' : 'Passenger'}`;
}

// ---- Question cards ----

export type Trait = Age | Sex | Role | DeckId;
export type QuestionKind = Trait | 'tally';

export interface QuestionDef {
  kind: QuestionKind;
  name: string;
  copies: number;
  /** Plural noun used when asking. */
  noun: string;
}

export const QUESTIONS: QuestionDef[] = [
  { kind: 'kid', name: 'Kid', copies: 3, noun: 'kids' },
  { kind: 'adult', name: 'Adult', copies: 3, noun: 'adults' },
  { kind: 'senior', name: 'Senior', copies: 3, noun: 'seniors' },
  { kind: 'male', name: 'Male', copies: 3, noun: 'male characters' },
  { kind: 'female', name: 'Female', copies: 3, noun: 'female characters' },
  { kind: 'crew', name: 'Crew', copies: 3, noun: 'crew' },
  { kind: 'passenger', name: 'Passenger', copies: 3, noun: 'passengers' },
  { kind: 'upper', name: 'Upper Deck', copies: 2, noun: 'characters who start on the Upper Deck' },
  { kind: 'main', name: 'Main Deck', copies: 2, noun: 'characters who start on the Main Deck' },
  { kind: 'lower', name: 'Lower Deck', copies: 2, noun: 'characters who start on the Lower Deck' },
  { kind: 'tally', name: "Purser's Tally", copies: 3, noun: '' },
];
export const QUESTION_BY_KIND = Object.fromEntries(QUESTIONS.map((q) => [q.kind, q])) as Record<QuestionKind, QuestionDef>;

/** A question card in play, e.g. "kid#2". */
export type QCard = string;
export const qKind = (c: QCard) => c.split('#')[0] as QuestionKind;

export const QUESTION_DECK: QCard[] = QUESTIONS.flatMap((q) => Array.from({ length: q.copies }, (_, i) => `${q.kind}#${i + 1}`));

/** Does a character have this trait? Follows the rulebook's rules for the ship's cats. */
export function hasTrait(s: Suspect, t: Trait): boolean {
  switch (t) {
    case 'kid': case 'adult': case 'senior': return s.age === t;
    case 'male': case 'female': return s.sex.includes(t);
    case 'crew': case 'passenger': return s.role === t;
    default: return ROOM_BY_ID[s.start].deck === t;
  }
}

/** How many of `hand` have every trait in `traits`. */
export function countMatching(hand: SuspectId[], traits: Trait[]): number {
  return hand.filter((id) => traits.every((t) => hasTrait(SUSPECT_BY_ID[id], t))).length;
}

/** "Do you hold any female crew?" / "How many seniors do you hold?" */
export function questionText(traits: Trait[], tally: boolean): string {
  const adj: string[] = [];
  let noun = 'characters';
  const decks: DeckId[] = [];
  for (const t of traits) {
    if (t === 'upper' || t === 'main' || t === 'lower') decks.push(t);
    else if (t === 'crew') noun = noun === 'characters' ? 'crew' : `${noun} who are crew`;
    else if (t === 'passenger') noun = noun === 'characters' ? 'passengers' : `${noun} who are passengers`;
    else adj.push(t);
  }
  let phrase = [...adj, noun].join(' ');
  if (decks.length) phrase += ` who start on the ${decks.map((d) => DECK_BY_ID[d].name).join(' and ')}`;
  return tally ? `How many ${phrase} do you hold?` : `Do you hold any ${phrase}?`;
}

// ---- Events ----

export type EventId = 'powercut' | 'purser' | 'firedrill' | 'stairwell' | 'lostlist' | 'inspection'
  | 'roughseas' | 'buffet' | 'telegram';

export interface GameEvent {
  id: EventId;
  name: string;
  effect: string;
  /** Completes "take a question card if you move a character ...". */
  reward: string;
}

export const EVENTS: GameEvent[] = [
  { id: 'powercut', name: 'Power Cut', effect: 'The lift is out. Pawns on the Lower Deck when the card is turned up can’t be moved.', reward: 'onto the Main Deck' },
  { id: 'purser', name: 'Purser Called Away', effect: 'Nobody can inspect the safe ledger.', reward: 'into the Library or the Smoking Room' },
  { id: 'firedrill', name: 'Dance Floor Fire Drill', effect: 'Every pawn on the Main Deck moves to the Ballroom.', reward: 'off the Upper Deck' },
  { id: 'stairwell', name: 'Stairwell Crowd', effect: 'Neither stairway can be used. Only the lift runs.', reward: 'by lift' },
  { id: 'lostlist', name: 'Lost Passenger List', effect: 'The first player swaps any two character pawns on the board.', reward: 'into a room where a passenger already is' },
  { id: 'inspection', name: 'Captain’s Inspection', effect: 'The first player names another player, who must show one character card face up to everyone.', reward: 'into a room where a crew member already is' },
  { id: 'roughseas', name: 'Rough Seas', effect: 'The ship pitches and rolls. Each player has only 2 steps to spend.', reward: 'onto the Lower Deck' },
  { id: 'buffet', name: 'Midnight Buffet', effect: 'The Galley is serving supper. Every pawn on the Lower Deck moves to the Galley.', reward: 'into the Galley' },
  { id: 'telegram', name: 'Wireless Telegram', effect: 'A message from shore. On their turn, the first player may ask one extra question.', reward: 'onto the Captain’s Bridge' },
];

export const EVENT_BY_ID = Object.fromEntries(EVENTS.map((e) => [e.id, e])) as Record<EventId, GameEvent>;

// ---- Movement ----

export const LEDGER_ROOM: RoomId = 'pursers';
/** Steps a player spends each turn, split among any characters. */
export const STEPS_PER_TURN = 4;
export const BANK_SIZE = 3;
export const MAX_QUESTIONS = 5;

export interface MoveRules {
  noStairs?: boolean;
  noLift?: boolean;
}

export function neighbours(room: RoomId, rules: MoveRules = {}): { to: RoomId; kind: ConnectionKind }[] {
  const out: { to: RoomId; kind: ConnectionKind }[] = [];
  for (const c of CONNECTIONS) {
    if (rules.noStairs && c.kind === 'stairs') continue;
    if (rules.noLift && c.kind === 'lift') continue;
    if (c.a === room) out.push({ to: c.b, kind: c.kind });
    else if (c.b === room) out.push({ to: c.a, kind: c.kind });
  }
  return out;
}

/** Shortest route to every reachable room: steps, and whether the route rides the lift. */
export function routesFrom(from: RoomId, rules: MoveRules = {}): Partial<Record<RoomId, { steps: number; lift: boolean }>> {
  const out: Partial<Record<RoomId, { steps: number; lift: boolean }>> = { [from]: { steps: 0, lift: false } };
  const queue: RoomId[] = [from];
  while (queue.length) {
    const r = queue.shift()!;
    for (const n of neighbours(r, rules)) {
      const viaLift = out[r]!.lift || n.kind === 'lift';
      const steps = out[r]!.steps + 1;
      const cur = out[n.to];
      if (!cur) {
        out[n.to] = { steps, lift: viaLift };
        queue.push(n.to);
      } else if (cur.steps === steps && viaLift && !cur.lift) {
        cur.lift = true; // prefer the lift when it's just as short
      }
    }
  }
  return out;
}

/** Fewest steps from `from` to every reachable room. */
export function distancesFrom(from: RoomId, rules: MoveRules = {}): Partial<Record<RoomId, number>> {
  const r = routesFrom(from, rules);
  return Object.fromEntries(Object.entries(r).map(([k, v]) => [k, v!.steps]));
}
