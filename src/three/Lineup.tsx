// Close-up of all six suspect pawns. Open the app with ?lineup to see it.
import { Canvas } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import { SUSPECTS } from '../game/data';
import { Character } from './Characters';

export function Lineup() {
  return (
    <div style={{ height: '100dvh', display: 'flex', flexDirection: 'column' }}>
      <div style={{ flex: 1 }}>
        <Canvas shadows camera={{ position: [0, 2.6, 5.2], fov: 35 }} dpr={[1, 2]}>
          <color attach="background" args={['#F4EDE0']} />
          <ambientLight intensity={0.8} />
          <directionalLight position={[2, 4, 5]} intensity={1.5} castShadow />
          {SUSPECTS.map((s, i) => (
            <group key={s.id} position={[((i % 7) - (i < 7 ? 3 : 2.5)) * 0.62, 0, i < 7 ? -0.9 : 0.6]}>
              <Character suspect={s.id} />
            </group>
          ))}
          <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
            <planeGeometry args={[10, 10]} />
            <shadowMaterial opacity={0.15} />
          </mesh>
          <OrbitControls target={[0, 0.3, -0.15]} />
        </Canvas>
      </div>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px 16px', justifyContent: 'center', padding: 8, background: '#14213D', fontSize: 13 }}>
        {SUSPECTS.map((s) => <span key={s.id}>{s.name}</span>)}
      </div>
    </div>
  );
}
