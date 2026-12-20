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
  | 'suite' | 'ballroom' | 'promenade' | 'boatdeck'
  | 'bridge' | 'library' | 'smoking' | 'pursers'
  | 'crew' | 'galley' | 'engine' | 'cargo';

export interface Room {
  id: RoomId;
  name: string;
  deck: DeckId;
  /** 0 = bow, 3 = stern */
  slot: number;
  link?: 'lift' | 'fore' | 'aft';
}

export const ROOMS: Room[] = [
  { id: 'suite', name: 'First-Class Suite', deck: 'upper', slot: 0, link: 'lift' },
  { id: 'ballroom', name: 'Ballroom', deck: 'upper', slot: 1, link: 'fore' },
  { id: 'promenade', name: 'Promenade', deck: 'upper', slot: 2 },
  { id: 'boatdeck', name: 'Boat Deck', deck: 'upper', slot: 3, link: 'aft' },
  { id: 'bridge', name: "Captain's Bridge", deck: 'main', slot: 0, link: 'lift' },
  { id: 'library', name: 'Library', deck: 'main', slot: 1, link: 'fore' },
  { id: 'smoking', name: 'Smoking Room', deck: 'main', slot: 2 },
  { id: 'pursers', name: "Purser's Office", deck: 'main', slot: 3, link: 'aft' },
  { id: 'crew', name: 'Crew Quarters', deck: 'lower', slot: 0, link: 'lift' },
  { id: 'galley', name: 'Galley', deck: 'lower', slot: 1, link: 'fore' },
  { id: 'engine', name: 'Engine Room', deck: 'lower', slot: 2 },
  { id: 'cargo', name: 'Cargo Hold', deck: 'lower', slot: 3, link: 'aft' },
];

export const ROOM_BY_ID = Object.fromEntries(ROOMS.map((r) => [r.id, r])) as Record<RoomId, Room>;

export type ConnectionKind = 'walk' | 'stairs' | 'lift';
export interface Connection {
  a: RoomId;
  b: RoomId;
  kind: ConnectionKind;
}

export const CONNECTIONS: Connection[] = [
  // Rooms side by side on the same deck
  { a: 'suite', b: 'ballroom', kind: 'walk' },
  { a: 'ballroom', b: 'promenade', kind: 'walk' },
  { a: 'promenade', b: 'boatdeck', kind: 'walk' },
  { a: 'bridge', b: 'library', kind: 'walk' },
  { a: 'library', b: 'smoking', kind: 'walk' },
  { a: 'smoking', b: 'pursers', kind: 'walk' },
  { a: 'crew', b: 'galley', kind: 'walk' },
  { a: 'galley', b: 'engine', kind: 'walk' },
  { a: 'engine', b: 'cargo', kind: 'walk' },
  // Fore stairs: one deck per flight
  { a: 'ballroom', b: 'library', kind: 'stairs' },
  { a: 'library', b: 'galley', kind: 'stairs' },
  // Aft stairs
  { a: 'boatdeck', b: 'pursers', kind: 'stairs' },
  { a: 'pursers', b: 'cargo', kind: 'stairs' },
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
  /** Flavour only in this version of the rules. */
  alibi: string;
  color: string;
  /** The ship's cats have no age. */
  age: Age | null;
  /** The ship's cats count as both. */
  sex: Sex[];
  role: Role;
}

/** All 13 characters, as on the cards. Players take pawns in this order, so Lady Ashworth goes first. */
export const SUSPECTS: Suspect[] = [
  { id: 'ashworth', name: 'Lady Evangeline Ashworth', title: 'Countess', start: 'suite', alibi: 'I was at the ballroom all evening, dancing with the Captain.', color: '#8e3b8a', age: 'senior', sex: ['female'], role: 'passenger' },
  { id: 'whitcombe', name: 'Archibald Whitcombe', title: "Ship's Second Officer", start: 'bridge', alibi: 'I was on watch on the bridge. Ask the helmsman.', color: '#2f5fa8', age: 'adult', sex: ['male'], role: 'crew' },
  { id: 'delacroix', name: 'Vivienne Delacroix', title: 'Jazz Singer', start: 'promenade', alibi: 'I was rehearsing in the Smoking Room until midnight.', color: '#c0392b', age: 'adult', sex: ['female'], role: 'passenger' },
  { id: 'orourke', name: "Patrick O'Rourke", title: 'Engineer', start: 'engine', alibi: 'I was below with the boilers. Nobody comes down there at night.', color: '#3a7d44', age: 'senior', sex: ['male'], role: 'crew' },
  { id: 'hale', name: 'Winifred Hale', title: "Purser's Assistant", start: 'pursers', alibi: "I was balancing the safe ledger. I've got the figures to prove it.", color: '#e0b020', age: 'adult', sex: ['female'], role: 'crew' },
  { id: 'mulligan', name: 'Eddie Mulligan', title: 'Stowaway', start: 'cargo', alibi: "I was hiding in the hold. I didn't see a thing.", color: '#7a6a58', age: 'kid', sex: ['male'], role: 'passenger' },
  { id: 'clementine', name: 'Clementine Ashworth', title: "The Countess's Granddaughter", start: 'boatdeck', alibi: 'I was in the Library, reading past my bedtime.', color: '#e48fa0', age: 'kid', sex: ['female'], role: 'passenger' },
  { id: 'pickering', name: 'Daisy Pickering', title: 'Bellgirl', start: 'crew', alibi: 'I was polishing the brass rails in the Ballroom.', color: '#7a4a2a', age: 'kid', sex: ['female'], role: 'crew' },
  { id: 'cobb', name: 'Freddie Cobb', title: 'Bellboy', start: 'galley', alibi: 'I was running trays to the Smoking Room all night.', color: '#c0652f', age: 'kid', sex: ['male'], role: 'crew' },
  { id: 'kingsley', name: 'Jasper Kingsley', title: 'Society Reporter', start: 'smoking', alibi: 'I was interviewing the Countess in her suite.', color: '#8c6a48', age: 'adult', sex: ['male'], role: 'passenger' },
  { id: 'pruitt', name: 'Agnes Pruitt', title: 'Head Stewardess', start: 'ballroom', alibi: 'I was folding linens in the Crew Quarters.', color: '#555049', age: 'senior', sex: ['female'], role: 'crew' },
  { id: 'fairfax', name: 'Colonel Reginald Fairfax', title: 'Retired Colonel', start: 'library', alibi: 'I was on the Promenade, taking my evening constitutional.', color: '#8f1720', age: 'senior', sex: ['male'], role: 'passenger' },
  { id: 'cats', name: 'Port & Starboard', title: "The Ship's Cats", start: 'galley', alibi: 'Mrrrow. (They were asleep on a coil of rope. Probably.)', color: '#e08a3c', age: null, sex: ['male', 'female'], role: 'crew' },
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

export type EventId = 'powercut' | 'purser' | 'firedrill' | 'stairwell' | 'lostlist' | 'inspection';

export interface GameEvent {
  id: EventId;
  name: string;
  effect: string;
  reward: string;
}

export const EVENTS: GameEvent[] = [
  { id: 'powercut', name: 'Power Cut', effect: 'The lift is out. Pawns on the Lower Deck when the card is turned up skip their next move.', reward: 'end your move on the Main Deck' },
  { id: 'purser', name: 'Purser Called Away', effect: 'Nobody can inspect the safe ledger.', reward: 'end your move in the Library or the Smoking Room' },
  { id: 'firedrill', name: 'Dance Floor Fire Drill', effect: 'Every detective pawn not on the Upper Deck moves to the Ballroom.', reward: 'leave the Upper Deck' },
  { id: 'stairwell', name: 'Stairwell Crowd', effect: 'Neither stairway can be used. Only the lift runs.', reward: 'ride the lift' },
  { id: 'lostlist', name: 'Lost Passenger List', effect: 'The first player swaps any two character pawns on the board.', reward: 'end your move in a room with a passenger pawn' },
  { id: 'inspection', name: 'Captain’s Inspection', effect: 'The first player names another player, who must show one character card face up to everyone.', reward: 'end your move in a room with a crew pawn' },
];

export const EVENT_BY_ID = Object.fromEntries(EVENTS.map((e) => [e.id, e])) as Record<EventId, GameEvent>;

// ---- Movement ----

export const LEDGER_ROOM: RoomId = 'pursers';
export const STEPS_PER_TURN = 3;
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
