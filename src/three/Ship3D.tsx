import { Canvas, useThree } from '@react-three/fiber';
import { Html, OrbitControls } from '@react-three/drei';
import { useEffect, useMemo, useState } from 'react';
import { Character } from './Characters';
import {
  CONNECTIONS, DECKS, ROOMS, ROOM_BY_ID, SUSPECTS,
  type RoomId, type SuspectId,
} from '../game/data';

const ROOM_H = 0.35;
const DECK_GAP = 2.8;

const NAVY = '#14213D';
const CREAM = '#F4EDE0';
const BRASS = '#C9A25A';
const TEAL = '#1F5C5C';

const deckLevel = Object.fromEntries(DECKS.map((d) => [d.id, d.level]));

// Floor plans traced from the ship board drawing (its pixel units): [x0, y0, x1, y1], bow on the left,
// starboard at the top (far side on screen), port at the bottom (near side). L-shaped rooms have two parts.
type Rect = [number, number, number, number];
const PLAN: Record<RoomId, Rect[]> = {
  suite: [[196, 74, 392, 226]],
  ballroom: [[402, 74, 700, 226]],
  promenade: [[710, 74, 1050, 226]],
  boat_fs: [[196, 22, 397, 64]],
  boat_ms: [[397, 22, 705, 64]],
  boat_as: [[705, 22, 1120, 64], [1050, 64, 1120, 150]],
  boat_fp: [[196, 236, 397, 278]],
  boat_mp: [[397, 236, 705, 278]],
  boat_ap: [[705, 236, 1120, 278], [1050, 150, 1120, 236]],
  bridge: [[196, 22, 404, 278]],
  library: [[414, 22, 860, 130], [414, 130, 590, 278]],
  smoking: [[600, 140, 1120, 278]],
  pursers: [[870, 22, 1120, 130]],
  crew: [[196, 22, 420, 278]],
  galley: [[430, 22, 640, 150]],
  engine: [[650, 22, 860, 278], [430, 160, 650, 278]],
  cargo: [[870, 22, 1120, 278]],
};
/** Plan units per 3D unit (along the ship, and across it, squashed a little so lower decks stay visible), and the plan's centre. */
const K = 75;
const KZ = 90;
const CX = 658;
const CY = 150;
const PLAN_L = (1120 - 196) / K;
const PLAN_D = (278 - 22) / KZ;
const toX = (px: number) => (px - CX) / K;
const toZ = (py: number) => (py - CY) / KZ;

/** Where the stairs and lift sit on each deck (plan units), for drawing them. */
const STAIR_X = { fore: 520, aft: 1000, lift: 196 };

/** Centre of a room's main part, on its deck. */
export function roomPosition(id: RoomId): [number, number, number] {
  const [x0, y0, x1, y1] = PLAN[id][0];
  return [toX((x0 + x1) / 2), deckLevel[ROOM_BY_ID[id].deck] * DECK_GAP, toZ((y0 + y1) / 2)];
}

/** Spots for pawns in a room: a grid inside its main part, front rows first so they stay visible. */
function pawnSpot(id: RoomId, index: number): [number, number, number] {
  const [x0, y0, x1, y1] = PLAN[id][0];
  const w = (x1 - x0) / K;
  const d = (y1 - y0) / KZ;
  const step = 0.62;
  const cols = Math.max(1, Math.floor((w - 0.2) / step));
  const rows = Math.max(1, Math.floor((d - 0.2) / step));
  const col = index % cols;
  const row = Math.floor(index / cols) % rows;
  const x = toX(x0) + (w - (cols - 1) * step) / 2 + col * step;
  const z = toZ(y1) - (d - (rows - 1) * step) / 2 - row * step;
  return [x, deckLevel[ROOM_BY_ID[id].deck] * DECK_GAP, z];
}

interface ShipProps {
  pawns: Record<SuspectId, RoomId>;
  currentRoom?: RoomId;
  reachable: Set<RoomId>;
  /** The character picked to move: ringed on the board. */
  selected?: SuspectId | null;
  onRoomClick: (room: RoomId) => void;
  /** Tapping a pawn picks it to move. */
  onPawnClick?: (suspect: SuspectId) => void;
}

function Room({ id, highlight, current, onClick }: { id: RoomId; highlight: boolean; current: boolean; onClick: () => void }) {
  const [hover, setHover] = useState(false);
  // drei <Html> can miss its first mount before the canvas is attached; mount labels a frame later.
  const [labelReady, setLabelReady] = useState(false);
  useEffect(() => { const t = requestAnimationFrame(() => setLabelReady(true)); return () => cancelAnimationFrame(t); }, []);
  const [, y] = roomPosition(id);
  const room = ROOM_BY_ID[id];
  const [lx0, ly0, lx1] = PLAN[id][0];
  const color = current ? TEAL : highlight ? (hover ? '#e2c27f' : BRASS) : hover ? '#ffffff' : CREAM;
  return (
    <group position={[0, y, 0]}>
      {PLAN[id].map(([x0, y0, x1, y1], i) => (
        <mesh
          key={i}
          position={[toX((x0 + x1) / 2), ROOM_H / 2, toZ((y0 + y1) / 2)]}
          onClick={(e) => { e.stopPropagation(); onClick(); }}
          onPointerOver={(e) => { e.stopPropagation(); setHover(true); }}
          onPointerOut={() => setHover(false)}
          castShadow
          receiveShadow
        >
          <boxGeometry args={[(x1 - x0) / K - 0.04, ROOM_H, (y1 - y0) / KZ - 0.04]} />
          <meshStandardMaterial color={color} transparent opacity={0.92} />
        </mesh>
      ))}
      {labelReady && <Html position={[toX((lx0 + lx1) / 2), ROOM_H + 0.05, toZ(ly0) + 0.15]} center distanceFactor={9} zIndexRange={[10, 0]} style={{ pointerEvents: 'none' }}>
        <div className={`room-label${current ? ' current' : ''}${highlight ? ' reach' : ''}`}>
          {room.short ?? room.name}
          {id === 'pursers' && <span className="room-tag"> 📒</span>}
          {room.link === 'lift' && <span className="room-tag" title="Lift"> ⇕ lift</span>}
          {(room.link === 'fore' || room.link === 'aft') && <span className="room-tag" title="Stairs"> ⇅ stairs</span>}
        </div>
      </Html>}
    </group>
  );
}

function Pawn({ suspect, room, index, mine, onClick }: { suspect: SuspectId; room: RoomId; index: number; mine: boolean; onClick?: () => void }) {
  const [px, y, pz] = pawnSpot(room, index);
  return (
    <group position={[px, y + ROOM_H, pz]}>
      <group scale={1.5} onClick={onClick && ((e) => { e.stopPropagation(); onClick(); })}>
        <Character suspect={suspect} />
      </group>
      {mine && (
        <mesh position={[0, 0.02, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[0.32, 0.4, 32]} />
          <meshBasicMaterial color={BRASS} />
        </mesh>
      )}
    </group>
  );
}

/** Stair flights between decks (behind the rooms, so they don't hide pawns) and the lift shaft at the bow. */
function Links() {
  return (
    <>
      {CONNECTIONS.filter((c) => c.kind === 'stairs').map((c) => {
        const [, ay] = roomPosition(c.a);
        const [, by] = roomPosition(c.b);
        const top = Math.max(ay, by);
        const bottom = Math.min(ay, by);
        const len = Math.hypot(top - bottom, 1.2);
        const angle = Math.atan2(top - bottom, 1.2);
        const x = toX(ROOM_BY_ID[c.a].link === 'fore' ? STAIR_X.fore : STAIR_X.aft);
        return (
          <mesh key={`${c.a}-${c.b}`} position={[x, (top + bottom) / 2 + ROOM_H / 2, -PLAN_D / 2 - 0.1]} rotation={[-angle, 0, 0]}>
            <boxGeometry args={[0.6, 0.06, len]} />
            <meshStandardMaterial color={BRASS} />
          </mesh>
        );
      })}
      <mesh position={[toX(STAIR_X.lift) - 0.35, DECK_GAP + ROOM_H / 2, 0]}>
        <boxGeometry args={[0.45, DECK_GAP * 2 + ROOM_H, 0.45]} />
        <meshStandardMaterial color={BRASS} transparent opacity={0.5} />
      </mesh>
    </>
  );
}

function Hull() {
  const length = PLAN_L + 1.6;
  return (
    <group>
      {DECKS.map((d) => (
        <mesh key={d.id} position={[0, d.level * DECK_GAP - 0.06, 0]} receiveShadow>
          <boxGeometry args={[length, 0.12, PLAN_D + 0.5]} />
          <meshStandardMaterial color={d.level === 0 ? '#2b3a5c' : '#22304f'} />
        </mesh>
      ))}
      <mesh position={[0, -0.9, 0]}>
        <boxGeometry args={[length + 0.6, 1.5, PLAN_D + 1.6]} />
        <meshStandardMaterial color={NAVY} />
      </mesh>
      <mesh position={[0, -1.72, 0]}>
        <boxGeometry args={[length + 0.6, 0.14, PLAN_D + 1.62]} />
        <meshStandardMaterial color="#7A2E3A" />
      </mesh>
      {/* funnels */}
      {[-1.2, 1.6].map((fx) => (
        <mesh key={fx} position={[fx, DECK_GAP * 2 + 1.6, -0.6]}>
          <cylinderGeometry args={[0.35, 0.42, 1.6, 24]} />
          <meshStandardMaterial color={BRASS} />
        </mesh>
      ))}
    </group>
  );
}

/** Pull the camera back on narrow screens (phones in portrait) so the whole ship fits. */
function CameraFit() {
  const { camera, size } = useThree();
  useEffect(() => {
    const aspect = size.width / size.height;
    const k = Math.min(2.4, Math.max(1, 1.55 / aspect));
    camera.position.set(3 * k, 7 * k, 14 * k);
    camera.lookAt(0, 1.2, 0);
  }, [camera, size.width, size.height]);
  return null;
}

export function Ship3D({ pawns, currentRoom, reachable, selected, onRoomClick, onPawnClick }: ShipProps) {
  const pawnsByRoom = useMemo(() => {
    const m = new Map<RoomId, SuspectId[]>();
    for (const s of SUSPECTS) {
      const r = pawns[s.id];
      m.set(r, [...(m.get(r) ?? []), s.id]);
    }
    return m;
  }, [pawns]);

  return (
    <Canvas shadows camera={{ position: [3, 7, 13], fov: 45 }} dpr={[1, 2]}>
      <CameraFit />
      <color attach="background" args={['#0c1426']} />
      <ambientLight intensity={0.7} />
      <directionalLight position={[6, 12, 8]} intensity={1.4} castShadow />
      <group position={[0, -1.5, 0]}>
        <Hull />
        <Links />
        {ROOMS.map((r) => (
          <Room
            key={r.id}
            id={r.id}
            current={r.id === currentRoom}
            highlight={reachable.has(r.id)}
            onClick={() => onRoomClick(r.id)}
          />
        ))}
        {[...pawnsByRoom.entries()].flatMap(([room, list]) =>
          list.map((s, i) => <Pawn key={s} suspect={s} room={room} index={i} mine={s === selected} onClick={onPawnClick && (() => onPawnClick(s))} />),
        )}
      </group>
      <OrbitControls enablePan={false} minDistance={7} maxDistance={36} maxPolarAngle={Math.PI / 2.05} target={[0, 1.2, 0]} />
    </Canvas>
  );
}
