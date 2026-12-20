// Chibi pawns that match the suspect portraits on the cards (colours from the card canvas).
import type { ReactNode } from 'react';
import type { SuspectId } from '../game/data';

const INK = '#1C1A17';
const GOLD = '#C9A25A';
const CHEEK = '#F2A3A0';
const WHITE = '#F4F1EA';

// Proportions: a big round head on a small body.
const BODY_H = 0.36;
const HEAD_R = 0.2;
const HEAD_Y = BODY_H + HEAD_R - 0.02;

type V3 = [number, number, number];

function M({ color, rough = 0.6, metal = 0 }: { color: string; rough?: number; metal?: number }) {
  return <meshStandardMaterial color={color} roughness={rough} metalness={metal} />;
}

function Ball({ p, s = [1, 1, 1], r = 1, color, rough, metal, rot }: { p: V3; s?: V3; r?: number; color: string; rough?: number; metal?: number; rot?: V3 }) {
  return (
    <mesh position={p} scale={s} rotation={rot} castShadow>
      <sphereGeometry args={[r, 20, 14]} />
      <M color={color} rough={rough} metal={metal} />
    </mesh>
  );
}

/** A cap of a sphere around the head, for hair and hats. `cover` is how far down from the top it reaches (0..1 of PI). */
function Dome({ r, cover, color, tilt = -0.35, y = HEAD_Y, s = [1, 1, 1] }: { r: number; cover: number; color: string; tilt?: number; y?: number; s?: V3 }) {
  return (
    <mesh position={[0, y, 0]} rotation={[tilt, 0, 0]} scale={s} castShadow>
      <sphereGeometry args={[r, 28, 16, 0, Math.PI * 2, 0, Math.PI * cover]} />
      <meshStandardMaterial color={color} roughness={0.7} side={2} />
    </mesh>
  );
}

function Face({ skin, lips, eyeY = 0 }: { skin: string; lips: string; eyeY?: number }) {
  const ey = HEAD_Y - 0.005 + eyeY;
  return (
    <group>
      <Ball p={[0, HEAD_Y, 0]} r={HEAD_R} color={skin} rough={0.75} />
      {/* big shiny eyes */}
      {[-1, 1].map((x) => (
        <group key={x}>
          <Ball p={[x * 0.072, ey, 0.178]} s={[0.032, 0.04, 0.018]} color={INK} rough={0.15} />
          <Ball p={[x * 0.072 + 0.011, ey + 0.013, 0.193]} r={0.011} color="#FFFFFF" rough={0.1} />
          <Ball p={[x * 0.115, HEAD_Y - 0.06, 0.15]} s={[0.036, 0.02, 0.012]} rot={[0, x * 0.6, 0]} color={CHEEK} rough={0.9} />
        </group>
      ))}
      {/* smile */}
      <mesh position={[0, HEAD_Y - 0.07, 0.19]} rotation={[0.25, 0, Math.PI]}>
        <torusGeometry args={[0.024, 0.006, 8, 16, Math.PI]} />
        <M color={lips} rough={0.5} />
      </mesh>
    </group>
  );
}

function Body({ color, children }: { color: string; children?: ReactNode }) {
  return (
    <group>
      <mesh position={[0, BODY_H / 2, 0]} castShadow>
        <cylinderGeometry args={[0.11, 0.2, BODY_H, 24]} />
        <M color={color} />
      </mesh>
      {/* arms */}
      {[-1, 1].map((x) => (
        <Ball key={x} p={[x * 0.15, BODY_H * 0.55, 0.02]} s={[0.05, 0.12, 0.05]} rot={[0, 0, x * 0.35]} color={color} />
      ))}
      {children}
    </group>
  );
}

/** A thin ring around the neck, for scarves, collars and necklaces. */
function NeckRing({ color, r = 0.105, tube = 0.03, y = BODY_H - 0.01, metal = 0 }: { color: string; r?: number; tube?: number; y?: number; metal?: number }) {
  return (
    <mesh position={[0, y, 0]} rotation={[Math.PI / 2, 0, 0]}>
      <torusGeometry args={[r, tube, 10, 28]} />
      <M color={color} metal={metal} rough={metal ? 0.35 : 0.7} />
    </mesh>
  );
}

function Volkova() {
  const hair = '#5A2A22';
  return (
    <group>
      <Body color="#7A2E3A">
        {/* skin neckline and gold chain with the sapphire pendant */}
        <Ball p={[0, BODY_H - 0.04, 0.06]} s={[0.075, 0.05, 0.05]} color="#F0D2BC" />
        <NeckRing color={GOLD} r={0.118} tube={0.008} y={BODY_H - 0.03} metal={0.8} />
        <Ball p={[0, BODY_H - 0.085, 0.14]} s={[0.026, 0.032, 0.018]} color="#2B4C8C" rough={0.1} metal={0.3} />
      </Body>
      <Face skin="#F0D2BC" lips="#9E2B35" />
      <Dome r={HEAD_R + 0.018} cover={0.5} color={hair} tilt={-0.5} />
      {[-1, 1].map((x) => <Ball key={x} p={[x * 0.17, HEAD_Y - 0.03, -0.02]} s={[0.07, 0.11, 0.08]} color={hair} />)}
      {/* tiara */}
      <group position={[0, HEAD_Y + 0.19, 0.06]} rotation={[-0.35, 0, 0]} scale={1.2}>
        {[-2, -1, 0, 1, 2].map((i) => (
          <mesh key={i} position={[i * 0.035, i === 0 ? 0.03 : Math.abs(i) === 1 ? 0.018 : 0.008, Math.abs(i) * -0.006]}>
            <coneGeometry args={[0.014, i === 0 ? 0.08 : 0.05, 4]} />
            <M color={GOLD} metal={0.8} rough={0.3} />
          </mesh>
        ))}
        <Ball p={[0, 0.02, 0.012]} r={0.013} color="#2B4C8C" rough={0.1} />
      </group>
    </group>
  );
}

function Nowak() {
  return (
    <group>
      <Body color="#1C2B4A">
        {/* white shirt V, black tie, gold epaulettes */}
        <Ball p={[0, BODY_H - 0.05, 0.08]} s={[0.05, 0.06, 0.035]} color={WHITE} />
        <Ball p={[0, BODY_H - 0.09, 0.11]} s={[0.012, 0.04, 0.01]} color={INK} />
        {[-1, 1].map((x) => (
          <mesh key={x} position={[x * 0.13, BODY_H - 0.02, 0]} rotation={[0, 0, x * -0.25]}>
            <boxGeometry args={[0.1, 0.02, 0.09]} />
            <M color={GOLD} metal={0.7} rough={0.35} />
          </mesh>
        ))}
      </Body>
      <Face skin="#E8C4A8" lips="#A8645A" />
      <Dome r={HEAD_R + 0.012} cover={0.42} color="#6B4A33" tilt={-0.6} />
      {/* moustache */}
      <Ball p={[0, HEAD_Y - 0.05, 0.19]} s={[0.055, 0.016, 0.02]} color="#6B4A33" />
      {/* white peaked cap with a navy band, black visor and gold badge */}
      <group position={[0, HEAD_Y + 0.13, 0.01]} rotation={[-0.12, 0, 0]}>
        <mesh position={[0, 0.06, 0]} castShadow>
          <cylinderGeometry args={[0.23, 0.19, 0.06, 28]} />
          <M color={WHITE} rough={0.5} />
        </mesh>
        <mesh position={[0, 0.0, 0]} castShadow>
          <cylinderGeometry args={[0.19, 0.19, 0.06, 28]} />
          <M color="#14213D" />
        </mesh>
        <mesh position={[0, -0.03, 0.15]} rotation={[0.35, 0, 0]} scale={[1, 1, 0.6]}>
          <cylinderGeometry args={[0.14, 0.14, 0.012, 24, 1, false, -Math.PI / 2, Math.PI]} />
          <M color="#0B1222" rough={0.2} />
        </mesh>
        <Ball p={[0, 0.01, 0.19]} s={[0.025, 0.022, 0.01]} color={GOLD} metal={0.8} rough={0.3} />
      </group>
    </group>
  );
}

function Marchetti() {
  const hair = INK;
  return (
    <group>
      <Body color="#3B2E5A">
        <Ball p={[0, BODY_H - 0.035, 0.05]} s={[0.08, 0.05, 0.06]} color="#C68B6A" />
        {/* pearls */}
        {Array.from({ length: 9 }, (_, i) => {
          const a = Math.PI * (0.1 + (0.8 * i) / 8);
          return <Ball key={i} p={[Math.cos(a) * 0.13, BODY_H - 0.04 - Math.sin(a) * 0.035, Math.sin(a) * 0.13]} r={0.016} color="#F4F1EA" rough={0.2} />;
        })}
      </Body>
      <Face skin="#C68B6A" lips="#A3202E" />
      {/* black waves */}
      <Dome r={HEAD_R + 0.02} cover={0.52} color={hair} tilt={-0.45} />
      {[-1, 1].map((x) => (
        <group key={x}>
          <Ball p={[x * 0.17, HEAD_Y - 0.04, -0.01]} s={[0.075, 0.13, 0.09]} color={hair} rough={0.4} />
          <Ball p={[x * 0.19, HEAD_Y - 0.15, 0.0]} s={[0.055, 0.06, 0.07]} color={hair} rough={0.4} />
        </group>
      ))}
      <Ball p={[-0.07, HEAD_Y + 0.15, 0.1]} s={[0.09, 0.04, 0.06]} rot={[0, 0, 0.4]} color={hair} rough={0.4} />
      {/* pearl earrings */}
      {[-1, 1].map((x) => <Ball key={x} p={[x * 0.175, HEAD_Y - 0.09, 0.07]} r={0.016} color={WHITE} rough={0.15} />)}
      {/* coral flower */}
      <group position={[0.12, HEAD_Y + 0.13, 0.1]}>
        {Array.from({ length: 5 }, (_, i) => {
          const a = (i / 5) * Math.PI * 2;
          return <Ball key={i} p={[Math.cos(a) * 0.035, Math.sin(a) * 0.035, 0]} r={0.028} color="#D97757" rough={0.6} />;
        })}
        <Ball p={[0, 0, 0.02]} r={0.018} color="#E3C27E" />
      </group>
    </group>
  );
}

function Kowal() {
  return (
    <group>
      <Body color="#3E5C7A">
        {/* overall straps with brass buttons */}
        {[-1, 1].map((x) => (
          <group key={x}>
            <mesh position={[x * 0.07, BODY_H * 0.62, 0.135]} rotation={[-0.28, 0, 0]}>
              <boxGeometry args={[0.03, 0.17, 0.01]} />
              <M color="#2C4560" />
            </mesh>
            <Ball p={[x * 0.07, BODY_H * 0.42, 0.165]} r={0.014} color={GOLD} metal={0.7} rough={0.3} />
          </group>
        ))}
      </Body>
      {/* red neckerchief */}
      <NeckRing color="#A3202E" tube={0.03} />
      <mesh position={[0, BODY_H - 0.06, 0.1]} rotation={[0.3, 0, Math.PI]}>
        <coneGeometry args={[0.045, 0.07, 3]} />
        <M color="#A3202E" />
      </mesh>
      <Face skin="#D9A88A" lips="#8A5040" />
      {/* moustache and soot smudge */}
      <Ball p={[0, HEAD_Y - 0.05, 0.19]} s={[0.06, 0.015, 0.02]} color="#4A3A2E" />
      <Ball p={[0.1, HEAD_Y - 0.02, 0.165]} s={[0.035, 0.02, 0.01]} rot={[0, 0.55, 0.2]} color="#8C8378" rough={1} />
      {/* flat cap with a forward brim */}
      <Dome r={HEAD_R + 0.02} cover={0.38} color="#5B5446" tilt={-0.15} s={[1.05, 0.75, 1.1]} y={HEAD_Y + 0.04} />
      <mesh position={[0, HEAD_Y + 0.1, 0.17]} rotation={[0.25, 0, 0]} scale={[1, 1, 0.55]}>
        <cylinderGeometry args={[0.16, 0.16, 0.015, 24, 1, false, -Math.PI / 2, Math.PI]} />
        <M color="#47413A" />
      </mesh>
    </group>
  );
}

function Lindqvist() {
  const hair = '#D8B46A';
  return (
    <group>
      <Body color="#1F2D4F">
        {/* white blouse collar and gold brooch */}
        <Ball p={[0, BODY_H - 0.04, 0.07]} s={[0.07, 0.06, 0.05]} color={WHITE} />
        <NeckRing color={WHITE} tube={0.02} />
        <Ball p={[0, BODY_H - 0.1, 0.12]} r={0.014} color={GOLD} metal={0.8} rough={0.3} />
      </Body>
      <Face skin="#F2D7C4" lips="#B5555A" />
      <Dome r={HEAD_R + 0.014} cover={0.46} color={hair} tilt={-0.55} />
      {/* bun on top */}
      <Ball p={[0, HEAD_Y + 0.2, -0.04]} s={[0.1, 0.075, 0.09]} color={hair} />
      {/* round glasses */}
      {[-1, 1].map((x) => (
        <mesh key={x} position={[x * 0.072, HEAD_Y - 0.005, 0.2]}>
          <torusGeometry args={[0.048, 0.007, 8, 24]} />
          <M color="#14213D" rough={0.3} />
        </mesh>
      ))}
      <mesh position={[0, HEAD_Y + 0.005, 0.205]}>
        <boxGeometry args={[0.05, 0.008, 0.008]} />
        <M color="#14213D" />
      </mesh>
      {/* pencil tucked in her hair */}
      <mesh position={[0.15, HEAD_Y + 0.12, 0.02]} rotation={[0, 0, -0.8]}>
        <cylinderGeometry args={[0.01, 0.01, 0.16, 8]} />
        <M color={GOLD} />
      </mesh>
    </group>
  );
}

function Wisniewski() {
  return (
    <group>
      <Body color="#5C5A3A">
        {/* patch on the jacket */}
        <mesh position={[-0.1, BODY_H * 0.4, 0.14]} rotation={[-0.25, -0.45, 0.15]}>
          <boxGeometry args={[0.07, 0.07, 0.01]} />
          <M color="#7A6A48" />
        </mesh>
      </Body>
      {/* rust scarf */}
      <NeckRing color="#8A3B2E" tube={0.035} />
      <mesh position={[0.06, BODY_H - 0.1, 0.12]} rotation={[0.2, 0, 0.15]}>
        <boxGeometry args={[0.045, 0.11, 0.02]} />
        <M color="#8A3B2E" />
      </mesh>
      <Face skin="#B57B5A" lips="#7E4A3A" />
      {/* stubble */}
      {[-0.06, -0.035, -0.01, 0.015, 0.04, 0.065].map((x, i) => (
        <Ball key={i} p={[x, HEAD_Y - 0.1 + Math.abs(x) * 0.5, 0.17 - Math.abs(x) * 0.35]} r={0.006} color="#4A3020" />
      ))}
      {/* dark hair tufts */}
      {[-1, 1].map((x) => <Ball key={x} p={[x * 0.175, HEAD_Y + 0.0, 0.02]} s={[0.04, 0.08, 0.06]} color="#3A2618" />)}
      {/* newsboy cap: puffy crown, button, brim */}
      <Ball p={[0, HEAD_Y + 0.12, -0.01]} s={[0.23, 0.12, 0.23]} color="#6B4E33" rough={0.8} />
      <Ball p={[0, HEAD_Y + 0.24, -0.01]} r={0.022} color="#5A3F28" />
      <mesh position={[0, HEAD_Y + 0.08, 0.19]} rotation={[0.3, 0, 0]} scale={[1, 1, 0.5]}>
        <cylinderGeometry args={[0.15, 0.15, 0.015, 24, 1, false, -Math.PI / 2, Math.PI]} />
        <M color="#5A3F28" />
      </mesh>
    </group>
  );
}

const MODELS: Record<SuspectId, () => ReactNode> = {
  volkova: Volkova,
  nowak: Nowak,
  marchetti: Marchetti,
  kowal: Kowal,
  lindqvist: Lindqvist,
  wisniewski: Wisniewski,
};

export function Character({ suspect }: { suspect: SuspectId }) {
  const Model = MODELS[suspect];
  return <Model />;
}
