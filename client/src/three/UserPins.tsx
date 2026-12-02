import React, { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { Billboard, Html } from '@react-three/drei';
import { getPinPosition } from './terrainMath.js';
import { ConnectionPhase } from '../hooks/useConnectionSequence.js';

interface UserPinsProps {
  pins: Array<{ seed: number }>;
  mySeed?: number;
  myEmoji?: string;
  partnerSeed?: number;
  partnerEmoji?: string;
  phase: ConnectionPhase;
  isNight: boolean;
}

export const UserPins: React.FC<UserPinsProps> = ({
  pins,
  mySeed,
  myEmoji,
  partnerSeed,
  partnerEmoji,
  phase,
  isNight,
}) => {
  const radarRingRef = useRef<THREE.Mesh>(null);
  const shockwaveRef = useRef<THREE.Mesh>(null);

  const visiblePins = useMemo(() => {
    const filtered = pins.filter((p) => p.seed !== mySeed && p.seed !== partnerSeed).slice(0, 58);
    return filtered.map((p) => ({
      seed: p.seed,
      pos: getPinPosition(p.seed),
    }));
  }, [pins, mySeed, partnerSeed]);

  const myPos = useMemo(() => (mySeed ? getPinPosition(mySeed) : null), [mySeed]);
  const partnerPos = useMemo(() => (partnerSeed ? getPinPosition(partnerSeed) : null), [partnerSeed]);

  const isElevated = phase === 'matched' || phase === 'linking' || phase === 'diving';

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    if (radarRingRef.current && phase === 'queue') {
      const s = 1 + ((t * 1.4) % 1) * 3.5;
      radarRingRef.current.scale.set(s, s, 1);
      const mat = radarRingRef.current.material as THREE.MeshBasicMaterial;
      mat.opacity = Math.max(0, 0.75 * (1 - ((t * 1.4) % 1)));
    }
    if (shockwaveRef.current && phase === 'linking') {
      const s = 1 + ((t * 2) % 1) * 4.5;
      shockwaveRef.current.scale.set(s, s, 1);
      const mat = shockwaveRef.current.material as THREE.MeshBasicMaterial;
      mat.opacity = Math.max(0, 0.7 * (1 - ((t * 2) % 1)));
    }
  });

  return (
    <group>
      {/* Other online peers */}
      {visiblePins.map((pin) => (
        <mesh key={pin.seed} position={[pin.pos[0], pin.pos[1] + 0.35, pin.pos[2]]}>
          <octahedronGeometry args={[0.22, 0]} />
          <meshStandardMaterial
            color="#818cf8"
            emissive="#6366f1"
            emissiveIntensity={isNight ? 1.8 : 0.9}
            flatShading
          />
        </mesh>
      ))}

      {/* My Pin */}
      {myPos && (
        <group position={[myPos[0], myPos[1] + (isElevated ? 0.7 : 0.4), myPos[2]]}>
          <mesh>
            <octahedronGeometry args={[0.32, 0]} />
            <meshStandardMaterial
              color="#4f46e5"
              emissive="#4f46e5"
              emissiveIntensity={isNight ? 2.2 : 1.2}
              flatShading
            />
          </mesh>
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.32, 0]}>
            <ringGeometry args={[0.42, 0.56, 24]} />
            <meshBasicMaterial color="#4f46e5" side={THREE.DoubleSide} />
          </mesh>
          {phase === 'queue' && (
            <mesh ref={radarRingRef} rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.3, 0]}>
              <ringGeometry args={[0.5, 0.65, 24]} />
              <meshBasicMaterial color="#6366f1" transparent opacity={0.7} side={THREE.DoubleSide} />
            </mesh>
          )}
          {myEmoji && (
            <Billboard position={[0, 0.85, 0]}>
              <Html center distanceFactor={14}>
                <div className="px-1.5 py-0.5 rounded-full bg-white/90 dark:bg-slate-900/90 border border-indigo-500/40 text-sm shadow-sm pointer-events-none">
                  {myEmoji}
                </div>
              </Html>
            </Billboard>
          )}
        </group>
      )}

      {/* Matched Partner Pin */}
      {partnerPos && (phase === 'matched' || phase === 'linking' || phase === 'diving') && (
        <group position={[partnerPos[0], partnerPos[1] + (isElevated ? 0.7 : 0.4), partnerPos[2]]}>
          <mesh>
            <octahedronGeometry args={[0.34, 0]} />
            <meshStandardMaterial
              color="#10b981"
              emissive="#10b981"
              emissiveIntensity={isNight ? 2.4 : 1.3}
              flatShading
            />
          </mesh>
          {phase === 'linking' && (
            <mesh ref={shockwaveRef} rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.3, 0]}>
              <ringGeometry args={[0.5, 0.7, 24]} />
              <meshBasicMaterial color="#10b981" transparent opacity={0.7} side={THREE.DoubleSide} />
            </mesh>
          )}
          {partnerEmoji && (
            <Billboard position={[0, 0.85, 0]}>
              <Html center distanceFactor={14}>
                <div className="px-1.5 py-0.5 rounded-full bg-white/90 dark:bg-slate-900/90 border border-emerald-500/40 text-sm shadow-sm pointer-events-none">
                  {partnerEmoji}
                </div>
              </Html>
            </Billboard>
          )}
        </group>
      )}
    </group>
  );
};
