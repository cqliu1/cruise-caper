// Cards and ship layout for Cruise Caper, from the rulebook.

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

export type SuspectId = 'ashworth' | 'whitcombe' | 'delacroix' | 'orourke' | 'hale' | 'mulligan';

export interface Suspect {
  id: SuspectId;
  name: string;
  title: string;
  start: RoomId;
  alibi: string;
  alibiRoom: RoomId;
  color: string;
}

/** Turn order follows this list: Lady Ashworth goes first. */
export const SUSPECTS: Suspect[] = [
  { id: 'ashworth', name: 'Lady Evangeline Ashworth', title: 'Countess', start: 'suite', alibi: 'I was at the ballroom all evening, dancing with the Captain.', alibiRoom: 'ballroom', color: '#8e3b8a' },
  { id: 'whitcombe', name: 'Archibald Whitcombe', title: "Ship's Second Officer", start: 'bridge', alibi: 'I was on watch on the bridge. Ask the helmsman.', alibiRoom: 'bridge', color: '#2f5fa8' },
  { id: 'delacroix', name: 'Vivienne Delacroix', title: 'Jazz Singer', start: 'promenade', alibi: 'I was rehearsing in the Smoking Room until midnight.', alibiRoom: 'smoking', color: '#c0392b' },
  { id: 'orourke', name: "Patrick O'Rourke", title: 'Engineer', start: 'engine', alibi: 'I was below with the boilers. Nobody comes down there at night.', alibiRoom: 'engine', color: '#3a7d44' },
  { id: 'hale', name: 'Winifred Hale', title: "Purser's Assistant", start: 'pursers', alibi: "I was balancing the safe ledger. I've got the figures to prove it.", alibiRoom: 'pursers', color: '#e0b020' },
  { id: 'mulligan', name: 'Eddie Mulligan', title: 'Stowaway', start: 'cargo', alibi: "I was hiding in the hold. I didn't see a thing.", alibiRoom: 'cargo', color: '#7a6a58' },
];

export const SUSPECT_BY_ID = Object.fromEntries(SUSPECTS.map((s) => [s.id, s])) as Record<SuspectId, Suspect>;

export type HidingId = 'champagne' | 'lifeboat' | 'cello' | 'book' | 'coal' | 'mailbag';

export interface HidingPlace {
  id: HidingId;
  name: string;
  room: RoomId;
}

export const HIDING_PLACES: HidingPlace[] = [
  { id: 'champagne', name: 'Champagne Bucket', room: 'ballroom' },
  { id: 'lifeboat', name: 'Lifeboat Locker', room: 'boatdeck' },
  { id: 'cello', name: 'Cello Case', room: 'library' },
  { id: 'book', name: 'Hollow Book', room: 'smoking' },
  { id: 'coal', name: 'Coal Scuttle', room: 'galley' },
  { id: 'mailbag', name: 'Mailbag', room: 'cargo' },
];

export const HIDING_BY_ID = Object.fromEntries(HIDING_PLACES.map((h) => [h.id, h])) as Record<HidingId, HidingPlace>;

export type CardId = SuspectId | HidingId;

export function isSuspect(card: string): card is SuspectId {
  return card in SUSPECT_BY_ID;
}

export function cardName(card: CardId): string {
  return isSuspect(card) ? SUSPECT_BY_ID[card].name : HIDING_BY_ID[card].name;
}

export const LEDGER_ROOM: RoomId = 'pursers';
export const STEPS_PER_TURN = 3;

export function hidingInRoom(room: RoomId): HidingPlace | undefined {
  return HIDING_PLACES.find((h) => h.room === room);
}

export function alibiSuspectInRoom(room: RoomId): Suspect | undefined {
  return SUSPECTS.find((s) => s.alibiRoom === room);
}

export function neighbours(room: RoomId): RoomId[] {
  const out: RoomId[] = [];
  for (const c of CONNECTIONS) {
    if (c.a === room) out.push(c.b);
    else if (c.b === room) out.push(c.a);
  }
  return out;
}

/** Fewest steps from `from` to every room. */
export function distancesFrom(from: RoomId): Record<RoomId, number> {
  const dist = { [from]: 0 } as Record<RoomId, number>;
  const queue: RoomId[] = [from];
  while (queue.length) {
    const r = queue.shift()!;
    for (const n of neighbours(r)) {
      if (dist[n] === undefined) {
        dist[n] = dist[r] + 1;
        queue.push(n);
      }
    }
  }
  return dist;
}
