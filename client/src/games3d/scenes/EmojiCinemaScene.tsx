import React, { useEffect, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Text } from '@react-three/drei';
import * as THREE from 'three';
import { EmojiCinemaAdapted } from '../adapters.js';
import { damp, triggerJuiceCue } from '../gameJuice.js';

interface EmojiCinemaSceneProps {
  adapted: EmojiCinemaAdapted;
}

export const EmojiCinemaScene: React.FC<EmojiCinemaSceneProps> = ({ adapted }) => {
  const orbitRef = useRef<THREE.Group>(null);
  const clapperTopRef = useRef<THREE.Mesh>(null);
  const wobbleRef = useRef(0);
  const lastWrongRef = useRef(adapted.wrongCount);

  useEffect(() => {
    if (adapted.wrongCount > lastWrongRef.current) {
      wobbleRef.current = 0.4;
      triggerJuiceCue('miss');
    }
    lastWrongRef.current = adapted.wrongCount;
  }, [adapted.wrongCount]);

  useEffect(() => {
    if (adapted.solved) triggerJuiceCue('win');
  }, [adapted.solved]);

  useFrame((state, delta) => {
    const t = state.clock.elapsedTime;
    if (orbitRef.current) {
      orbitRef.current.rotation.y = Math.sin(t * 0.8) * 0.25;
      if (wobbleRef.current > 0) {
        wobbleRef.current = Math.max(0, wobbleRef.current - delta);
        orbitRef.current.position.x = Math.sin(t * 45) * 0.12 * (wobbleRef.current / 0.4);
      } else {
        orbitRef.current.position.x = 0;
      }
    }
    if (clapperTopRef.current) {
      const targetRot = adapted.solved ? 0 : 0.42;
      clapperTopRef.current.rotation.z = damp(clapperTopRef.current.rotation.z, targetRot, 12, delta);
    }
  });

  const count = adapted.emojis.length;

  return (
    <group>
      {/* Clapperboard base */}
      <group position={[0, -1.05, 0]}>
        <mesh>
          <boxGeometry args={[2.2, 0.85, 0.14]} />
          <meshStandardMaterial color="#0f172a" roughness={0.35} />
        </mesh>
        <mesh ref={clapperTopRef} position={[-1.1, 0.5, 0]} rotation={[0, 0, 0.42]}>
          <boxGeometry args={[2.2, 0.2, 0.14]} />
          <meshStandardMaterial color={adapted.solved ? '#10b981' : '#f59e0b'} roughness={0.3} />
        </mesh>
        <Text position={[0, 0, 0.09]} fontSize={0.2} color="#f8fafc" anchorX="center" anchorY="middle">
          {adapted.solved ? 'SCENE SOLVED!' : `ROUND ${adapted.round}`}
        </Text>
      </group>

      {/* Orbiting 3D Emoji Clue Blocks */}
      <group ref={orbitRef} position={[0, 0.45, 0]}>
        {adapted.emojis.map((emoji, idx) => {
          const x = (idx - (count - 1) / 2) * 0.88;
          return (
            <group key={`${idx}-${emoji}`} position={[x, Math.sin(idx) * 0.15, 0]}>
              <mesh>
                <boxGeometry args={[0.72, 0.72, 0.18]} />
                <meshPhysicalMaterial color="#1e293b" roughness={0.25} clearcoat={0.6} />
              </mesh>
              <Text position={[0, 0, 0.11]} fontSize={0.38} anchorX="center" anchorY="middle">
                {emoji}
              </Text>
            </group>
          );
        })}
      </group>
    </group>
  );
};
