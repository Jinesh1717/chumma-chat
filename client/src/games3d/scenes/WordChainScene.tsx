import React, { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Text } from '@react-three/drei';
import * as THREE from 'three';
import { WordChainAdapted } from '../adapters.js';

interface WordChainSceneProps {
  adapted: WordChainAdapted;
}

export const WordChainScene: React.FC<WordChainSceneProps> = ({ adapted }) => {
  const sparkRef = useRef<THREE.Mesh>(null);
  const words = adapted.words.length > 0 ? adapted.words : ['CHUMMA'];

  useFrame((state) => {
    if (sparkRef.current) {
      const s = 1 + Math.sin(state.clock.elapsedTime * 16) * 0.25;
      sparkRef.current.scale.set(s, s, s);
    }
  });

  const fuseWidth = Math.max(0.1, 4.0 * adapted.fuseRatio);

  return (
    <group>
      {/* Linked Chain Word Blocks */}
      {words.map((word, idx) => {
        const x = (idx - (words.length - 1) / 2) * 0.92;
        const isLast = idx === words.length - 1;
        return (
          <group key={`${idx}-${word}`} position={[x, 0.3, 0]}>
            <mesh>
              <boxGeometry args={[0.8, 0.54, 0.14]} />
              <meshPhysicalMaterial
                color={isLast ? '#6366f1' : '#334155'}
                roughness={0.3}
                clearcoat={0.45}
              />
            </mesh>
            <Text position={[0, 0, 0.09]} fontSize={0.13} maxWidth={0.7} color="#f8fafc" anchorX="center" anchorY="middle">
              {word.slice(0, 10).toUpperCase()}
            </Text>
          </group>
        );
      })}

      {/* Shortening Burning Fuse */}
      <mesh position={[0, -0.95, 0]}>
        <boxGeometry args={[4.0, 0.12, 0.08]} />
        <meshStandardMaterial color="#1e293b" />
      </mesh>
      <mesh position={[-2.0 + fuseWidth / 2, -0.95, 0.03]}>
        <boxGeometry args={[fuseWidth, 0.14, 0.1]} />
        <meshStandardMaterial
          color={adapted.fuseRatio < 0.3 ? '#ef4444' : '#f59e0b'}
          emissive="#ea580c"
          emissiveIntensity={0.4}
        />
      </mesh>
      <mesh ref={sparkRef} position={[-2.0 + fuseWidth, -0.95, 0.08]}>
        <sphereGeometry args={[0.12, 12, 12]} />
        <meshBasicMaterial color="#fde047" />
      </mesh>
    </group>
  );
};
