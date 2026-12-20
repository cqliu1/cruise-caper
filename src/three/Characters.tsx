// Chibi pawns that match the suspect portraits on the cards (colours from the card canvas).
import { Children, isValidElement, type ReactNode } from 'react';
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

/** Heads are drawn larger than they are modelled and sit right on the shoulders, with no neck showing. */
const HEAD_SCALE = 1.3;
const HEAD_SINK = 0.06;
const BIG_HEAD_Y = BODY_H + HEAD_R * HEAD_SCALE - HEAD_SINK;

/** Wraps a character: the Body stays as modelled; everything else (face, hair, hats) is the head, scaled about its centre. */
function Model({ children }: { children: ReactNode }) {
  const body: ReactNode[] = [];
  const head: ReactNode[] = [];
  Children.forEach(children, (c) => (isValidElement(c) && c.type === Body ? body : head).push(c));
  return (
    <group>
      {body}
      <group position={[0, BIG_HEAD_Y, 0]} scale={HEAD_SCALE}>
        <group position={[0, -HEAD_Y, 0]}>{head}</group>
      </group>
    </group>
  );
}

function Ashworth() {
  const hair = '#C9C4BC';
  return (
    <Model>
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
    </Model>
  );
}

function Whitcombe() {
  return (
    <Model>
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
    </Model>
  );
}

function Delacroix() {
  const hair = INK;
  return (
    <Model>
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
    </Model>
  );
}

function ORourke() {
  return (
    <Model>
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
      <Ball p={[0, HEAD_Y - 0.05, 0.19]} s={[0.06, 0.015, 0.02]} color="#C9C4BC" />
      <Ball p={[0.1, HEAD_Y - 0.02, 0.165]} s={[0.035, 0.02, 0.01]} rot={[0, 0.55, 0.2]} color="#8C8378" rough={1} />
      {/* flat cap with a forward brim */}
      <Dome r={HEAD_R + 0.02} cover={0.38} color="#5B5446" tilt={-0.15} s={[1.05, 0.75, 1.1]} y={HEAD_Y + 0.04} />
      <mesh position={[0, HEAD_Y + 0.1, 0.17]} rotation={[0.25, 0, 0]} scale={[1, 1, 0.55]}>
        <cylinderGeometry args={[0.16, 0.16, 0.015, 24, 1, false, -Math.PI / 2, Math.PI]} />
        <M color="#47413A" />
      </mesh>
    </Model>
  );
}

function Hale() {
  const hair = '#D8B46A';
  return (
    <Model>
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
    </Model>
  );
}

function Mulligan() {
  return (
    <Model>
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
    </Model>
  );
}


/** Small red pillbox hat with a gold band, worn by the bell staff. */
function Pillbox({ color = '#A3202E' }: { color?: string }) {
  return (
    <group position={[0.03, HEAD_Y + 0.205, 0.0]} rotation={[-0.1, 0, 0.15]}>
      <mesh castShadow>
        <cylinderGeometry args={[0.085, 0.09, 0.08, 20]} />
        <M color={color} />
      </mesh>
      <mesh position={[0, -0.015, 0]}>
        <cylinderGeometry args={[0.092, 0.092, 0.018, 20]} />
        <M color={GOLD} metal={0.7} rough={0.35} />
      </mesh>
    </group>
  );
}

function Buttons({ xs, ys, z = 0.15 }: { xs: number[]; ys: number[]; z?: number }) {
  return (
    <>
      {xs.flatMap((x) => ys.map((y) => (
        <Ball key={`${x}-${y}`} p={[x, y, z + (BODY_H - y) * -0.15]} r={0.014} color={GOLD} metal={0.7} rough={0.3} />
      )))}
    </>
  );
}

function Clementine() {
  const hair = '#E3C27E';
  return (
    <Model>
      <Body color="#F4F1EA">
        {/* navy sailor collar and red tie */}
        <mesh position={[0, BODY_H - 0.03, 0.02]} rotation={[0.2, 0, 0]}>
          <cylinderGeometry args={[0.13, 0.16, 0.05, 24]} />
          <M color="#1F2D4F" />
        </mesh>
        <mesh position={[0, BODY_H - 0.08, 0.135]} rotation={[0.3, 0, Math.PI]}>
          <coneGeometry args={[0.03, 0.06, 3]} />
          <M color="#A3202E" />
        </mesh>
      </Body>
      <Face skin="#F2D7C4" lips="#C0566A" />
      <Dome r={HEAD_R + 0.016} cover={0.5} color={hair} tilt={-0.45} />
      {/* bunches */}
      {[-1, 1].map((x) => <Ball key={x} p={[x * 0.2, HEAD_Y - 0.03, -0.02]} s={[0.06, 0.08, 0.06]} color={hair} />)}
      {/* pink bow */}
      <group position={[0.1, HEAD_Y + 0.16, 0.08]} rotation={[0, 0, -0.3]}>
        {[-1, 1].map((x) => (
          <mesh key={x} position={[x * 0.04, 0, 0]} rotation={[0, 0, x * Math.PI / 2]}>
            <coneGeometry args={[0.035, 0.07, 12]} />
            <M color="#F2A3A0" />
          </mesh>
        ))}
        <Ball p={[0, 0, 0.01]} r={0.018} color="#D9787A" />
      </group>
    </Model>
  );
}

function Pickering() {
  const hair = '#7A4A2A';
  return (
    <Model>
      <Body color="#1F2D4F">
        <Buttons xs={[0]} ys={[BODY_H * 0.75, BODY_H * 0.5, BODY_H * 0.25]} />
      </Body>
      <Face skin="#F0CBB0" lips="#B5555A" />
      <Dome r={HEAD_R + 0.014} cover={0.48} color={hair} tilt={-0.5} />
      {/* pigtails */}
      {[-1, 1].map((x) => <Ball key={x} p={[x * 0.2, HEAD_Y - 0.08, 0]} s={[0.045, 0.09, 0.045]} rot={[0, 0, x * 0.25]} color={hair} />)}
      <Pillbox />
    </Model>
  );
}

function Cobb() {
  return (
    <Model>
      <Body color="#A3202E">
        <Buttons xs={[-0.04, 0.04]} ys={[BODY_H * 0.72, BODY_H * 0.42]} />
      </Body>
      <Face skin="#F2D7C4" lips="#B5555A" />
      <Dome r={HEAD_R + 0.012} cover={0.42} color="#C0652F" tilt={-0.55} />
      {/* freckles */}
      {[-0.11, -0.085, 0.085, 0.11].map((x, i) => (
        <Ball key={i} p={[x, HEAD_Y - 0.035 - (i % 2) * 0.012, 0.165]} r={0.006} color="#C0652F" />
      ))}
      {/* navy cap with his red jacket (Daisy wears the opposite) */}
      <Pillbox color="#1F2D4F" />
    </Model>
  );
}

function Kingsley() {
  return (
    <Model>
      <Body color="#8C6A48">
        {/* white shirt and red bow tie */}
        <Ball p={[0, BODY_H - 0.05, 0.08]} s={[0.05, 0.06, 0.035]} color={WHITE} />
        {[-1, 1].map((x) => (
          <mesh key={x} position={[x * 0.025, BODY_H - 0.025, 0.11]} rotation={[0, 0, x * Math.PI / 2]}>
            <coneGeometry args={[0.02, 0.045, 8]} />
            <M color="#A3202E" />
          </mesh>
        ))}
      </Body>
      <Face skin="#E8C4A8" lips="#A8645A" />
      <Dome r={HEAD_R + 0.01} cover={0.4} color="#2A1E16" tilt={-0.6} />
      {/* fedora with a black band and a press card */}
      <group position={[0, HEAD_Y + 0.13, -0.01]} rotation={[-0.1, 0, 0.08]}>
        <mesh position={[0, -0.02, 0]} castShadow>
          <cylinderGeometry args={[0.3, 0.3, 0.015, 32]} />
          <M color="#3A322C" />
        </mesh>
        <mesh position={[0, 0.05, 0]} castShadow>
          <cylinderGeometry args={[0.15, 0.18, 0.13, 24]} />
          <M color="#4A4038" />
        </mesh>
        <mesh position={[0, 0.0, 0]}>
          <cylinderGeometry args={[0.182, 0.182, 0.03, 24]} />
          <M color={INK} />
        </mesh>
        <mesh position={[0.1, 0.04, 0.15]} rotation={[0, 0.5, 0.1]}>
          <boxGeometry args={[0.05, 0.06, 0.005]} />
          <M color={WHITE} />
        </mesh>
      </group>
    </Model>
  );
}

function Pruitt() {
  const hair = '#C9C4BC';
  return (
    <Model>
      <Body color="#1C1A17">
        <NeckRing color={WHITE} tube={0.025} />
        <Ball p={[0, BODY_H - 0.04, 0.08]} s={[0.07, 0.045, 0.04]} color={WHITE} />
      </Body>
      <Face skin="#F2D7C4" lips="#B5555A" />
      <Dome r={HEAD_R + 0.014} cover={0.46} color={hair} tilt={-0.55} />
      <Ball p={[0, HEAD_Y + 0.12, -0.15]} s={[0.085, 0.075, 0.07]} color={hair} />
      {/* white stewardess cap */}
      <mesh position={[0, HEAD_Y + 0.15, 0.05]} rotation={[-0.9, 0, 0]}>
        <torusGeometry args={[0.13, 0.025, 8, 24, Math.PI]} />
        <M color="#FFFFFF" rough={0.5} />
      </mesh>
    </Model>
  );
}

function Fairfax() {
  const white = '#E8E4DC';
  return (
    <Model>
      <Body color="#8F1720">
        <Ball p={[0, BODY_H - 0.03, 0.07]} s={[0.06, 0.045, 0.04]} color={WHITE} />
        {[-1, 1].map((x) => (
          <mesh key={x} position={[x * 0.13, BODY_H - 0.02, 0]} rotation={[0, 0, x * -0.25]}>
            <boxGeometry args={[0.1, 0.02, 0.09]} />
            <M color={GOLD} metal={0.7} rough={0.35} />
          </mesh>
        ))}
        {/* medals */}
        <Ball p={[-0.07, BODY_H * 0.62, 0.15]} s={[0.02, 0.02, 0.008]} color={GOLD} metal={0.8} rough={0.3} />
        <Ball p={[-0.025, BODY_H * 0.62, 0.16]} s={[0.02, 0.02, 0.008]} color="#B8B4AE" metal={0.8} rough={0.3} />
      </Body>
      <Face skin="#ECC9AE" lips="#A8645A" />
      {/* white side hair (bald on top) and a grand moustache */}
      {[-1, 1].map((x) => <Ball key={x} p={[x * 0.18, HEAD_Y + 0.01, -0.03]} s={[0.05, 0.08, 0.09]} color={white} />)}
      {[-1, 1].map((x) => <Ball key={x} p={[x * 0.04, HEAD_Y - 0.052, 0.188]} s={[0.05, 0.018, 0.02]} rot={[0, 0, x * -0.25]} color={white} />)}
      {/* monocle */}
      <mesh position={[0.072, HEAD_Y - 0.005, 0.2]}>
        <torusGeometry args={[0.05, 0.007, 8, 24]} />
        <M color={GOLD} metal={0.8} rough={0.3} />
      </mesh>
    </Model>
  );
}

function Cat({ x, fur, inner, eye, muzzle, chest, patches }: { x: number; fur: string; inner: string; eye: string; muzzle?: string; chest?: string; patches?: string }) {
  const hy = 0.3;
  return (
    <group position={[x, 0, 0]}>
      {/* body and tail */}
      <Ball p={[0, 0.11, 0]} s={[0.12, 0.12, 0.13]} color={fur} />
      <mesh position={[0.1, 0.12, -0.08]} rotation={[0.3, 0, -0.5]}>
        <torusGeometry args={[0.08, 0.02, 8, 16, Math.PI]} />
        <M color={fur} />
      </mesh>
      <NeckRing color="#1F2D4F" r={0.075} tube={0.015} y={0.21} />
      {/* head */}
      <Ball p={[0, hy, 0]} s={[0.15, 0.13, 0.13]} color={fur} />
      {[-1, 1].map((sx) => (
        <group key={sx}>
          <mesh position={[sx * 0.09, hy + 0.12, 0]} rotation={[0, 0, sx * -0.35]}>
            <coneGeometry args={[0.045, 0.09, 4]} />
            <M color={fur} />
          </mesh>
          <mesh position={[sx * 0.088, hy + 0.115, 0.018]} rotation={[0, 0, sx * -0.35]}>
            <coneGeometry args={[0.025, 0.055, 4]} />
            <M color={inner} />
          </mesh>
          <Ball p={[sx * 0.05, hy + 0.01, 0.115]} s={[0.026, 0.032, 0.015]} color={eye} rough={0.15} />
          <Ball p={[sx * 0.05 + 0.008, hy + 0.022, 0.127]} r={0.008} color="#FFFFFF" rough={0.1} />
          <Ball p={[sx * 0.085, hy - 0.04, 0.1]} s={[0.025, 0.014, 0.01]} rot={[0, sx * 0.6, 0]} color={CHEEK} />
        </group>
      ))}
      {muzzle && <Ball p={[0, hy - 0.04, 0.1]} s={[0.055, 0.04, 0.035]} color={muzzle} />}
      {/* white bib for a tuxedo cat */}
      {chest && <Ball p={[0, 0.13, 0.075]} s={[0.07, 0.08, 0.06]} color={chest} />}
      {/* grey patches */}
      {patches && (
        <>
          <Ball p={[-0.06, hy + 0.06, 0.07]} s={[0.05, 0.045, 0.04]} rot={[0, -0.5, 0]} color={patches} />
          <Ball p={[0.06, 0.15, -0.06]} s={[0.07, 0.06, 0.06]} color={patches} />
          <Ball p={[-0.07, 0.07, 0.05]} s={[0.04, 0.035, 0.04]} color={patches} />
        </>
      )}
      <Ball p={[0, hy - 0.025, 0.13]} s={[0.014, 0.01, 0.01]} color="#E58A8A" />
    </group>
  );
}

function ShipCats() {
  return (
    <group>
      {/* Left: Port, white with grey patches. Right: Starboard, with a black-and-white tuxedo coat. */}
      <Cat x={0.13} fur="#2A2826" inner="#5A5450" eye="#C9A23A" muzzle="#F4F1EA" chest="#F4F1EA" />
      <Cat x={-0.13} fur="#F4F1EA" inner="#F2B9B0" eye="#4A7FB0" patches="#8C8C8C" />
    </group>
  );
}

const MODELS: Record<SuspectId, () => ReactNode> = {
  ashworth: Ashworth,
  whitcombe: Whitcombe,
  delacroix: Delacroix,
  orourke: ORourke,
  hale: Hale,
  mulligan: Mulligan,
  clementine: Clementine,
  pickering: Pickering,
  cobb: Cobb,
  kingsley: Kingsley,
  pruitt: Pruitt,
  fairfax: Fairfax,
  cats: ShipCats,
};

/** Kids are drawn a little smaller. */
const SCALE: Partial<Record<SuspectId, number>> = { mulligan: 0.88, clementine: 0.82, pickering: 0.85, cobb: 0.85 };

export function Character({ suspect }: { suspect: SuspectId }) {
  const Model = MODELS[suspect];
  return (
    <group scale={SCALE[suspect] ?? 1}>
      <Model />
    </group>
  );
}
