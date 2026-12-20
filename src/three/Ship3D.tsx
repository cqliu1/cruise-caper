import { Canvas, useThree } from '@react-three/fiber';
import { Html, OrbitControls } from '@react-three/drei';
import { useEffect, useMemo, useState } from 'react';
import { Character } from './Characters';
import {
  CONNECTIONS, DECKS, ROOMS, ROOM_BY_ID, SUSPECTS,
  type RoomId, type SuspectId,
} from '../game/data';

const ROOM_W = 3;
const ROOM_D = 2.4;
const ROOM_H = 0.35;
const GAP = 0.25;
const DECK_GAP = 2.1;

const NAVY = '#14213D';
const CREAM = '#F4EDE0';
const BRASS = '#C9A25A';
const TEAL = '#1F5C5C';

const deckLevel = Object.fromEntries(DECKS.map((d) => [d.id, d.level]));

/** Bow on the left, stern on the right. */
export function roomPosition(id: RoomId): [number, number, number] {
  const r = ROOM_BY_ID[id];
  const x = (r.slot - 1.5) * (ROOM_W + GAP);
  const y = deckLevel[r.deck] * DECK_GAP;
  return [x, y, 0];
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
  const [x, y, z] = roomPosition(id);
  const room = ROOM_BY_ID[id];
  const color = current ? TEAL : highlight ? (hover ? '#e2c27f' : BRASS) : hover ? '#ffffff' : CREAM;
  return (
    <group position={[x, y, z]}>
      <mesh
        position={[0, ROOM_H / 2, 0]}
        onClick={(e) => { e.stopPropagation(); onClick(); }}
        onPointerOver={(e) => { e.stopPropagation(); setHover(true); }}
        onPointerOut={() => setHover(false)}
        castShadow
        receiveShadow
      >
        <boxGeometry args={[ROOM_W, ROOM_H, ROOM_D]} />
        <meshStandardMaterial color={color} transparent opacity={0.92} />
      </mesh>
      {labelReady && <Html position={[0, ROOM_H + 0.05, -ROOM_D / 2 + 0.15]} center distanceFactor={9} zIndexRange={[10, 0]} style={{ pointerEvents: 'none' }}>
        <div className={`room-label${current ? ' current' : ''}${highlight ? ' reach' : ''}`}>
          {room.name}
          {id === 'pursers' && <span className="room-tag"> 📒</span>}
          {room.link === 'lift' && <span className="room-tag" title="Lift"> ⇕ lift</span>}
          {(room.link === 'fore' || room.link === 'aft') && <span className="room-tag" title="Stairs"> ⇅ stairs</span>}
        </div>
      </Html>}
    </group>
  );
}

function Pawn({ suspect, room, index, mine, onClick }: { suspect: SuspectId; room: RoomId; index: number; mine: boolean; onClick?: () => void }) {
  const [x, y] = roomPosition(room);
  // Up to 4 pawns a row; front rows first so they stay visible.
  const col = index % 4;
  const row = Math.floor(index / 4);
  const px = x + (col - 1.5) * 0.7;
  const pz = [0.5, -0.1, -0.7, 1.0][row % 4];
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

function Links() {
  return (
    <>
      {CONNECTIONS.filter((c) => c.kind === 'stairs').map((c) => {
        const [ax, ay] = roomPosition(c.a);
        const [, by] = roomPosition(c.b);
        const top = Math.max(ay, by);
        const bottom = Math.min(ay, by);
        const len = Math.hypot(top - bottom, 1.2);
        const angle = Math.atan2(top - bottom, 1.2);
        return (
          <mesh key={`${c.a}-${c.b}`} position={[ax, (top + bottom) / 2 + ROOM_H / 2, -ROOM_D / 2 - 0.1]} rotation={[-angle, 0, 0]}>
            <boxGeometry args={[0.6, 0.06, len]} />
            <meshStandardMaterial color={BRASS} />
          </mesh>
        );
      })}
      {(() => {
        const [x] = roomPosition('suite');
        return (
          <mesh position={[x - ROOM_W / 2 - 0.35, DECK_GAP + ROOM_H / 2, 0]}>
            <boxGeometry args={[0.45, DECK_GAP * 2 + ROOM_H, 0.45]} />
            <meshStandardMaterial color={BRASS} transparent opacity={0.5} />
          </mesh>
        );
      })()}
    </>
  );
}

function Hull() {
  const length = 4 * ROOM_W + 3 * GAP + 1.6;
  return (
    <group>
      {DECKS.map((d) => (
        <mesh key={d.id} position={[0, d.level * DECK_GAP - 0.06, 0]} receiveShadow>
          <boxGeometry args={[length, 0.12, ROOM_D + 0.5]} />
          <meshStandardMaterial color={d.level === 0 ? '#2b3a5c' : '#22304f'} />
        </mesh>
      ))}
      <mesh position={[0, -0.9, 0]}>
        <boxGeometry args={[length + 0.6, 1.5, ROOM_D + 1.6]} />
        <meshStandardMaterial color={NAVY} />
      </mesh>
      <mesh position={[0, -1.72, 0]}>
        <boxGeometry args={[length + 0.6, 0.14, ROOM_D + 1.62]} />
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
    camera.position.set(3 * k, 7 * k, 13 * k);
    camera.lookAt(0, 0.8, 0);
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
      <OrbitControls enablePan={false} minDistance={7} maxDistance={36} maxPolarAngle={Math.PI / 2.05} target={[0, 0.8, 0]} />
    </Canvas>
  );
}
