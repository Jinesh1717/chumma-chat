import React, { useEffect, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Text } from '@react-three/drei';
import * as THREE from 'three';
import { easeOutCubic, triggerJuiceCue } from '../gameJuice.js';

interface CoinFlipSceneProps {
  winner: 'me' | 'partner';
  triggerKey?: string;
}

export const CoinFlipScene: React.FC<CoinFlipSceneProps> = ({ winner, triggerKey }) => {
  const coinRef = useRef<THREE.Group>(null);
  const progressRef = useRef(0);

  useEffect(() => {
    progressRef.current = 0;
    triggerJuiceCue('flip');
  }, [triggerKey]);

  useFrame((_, delta) => {
    const grp = coinRef.current;
    if (!grp) return;
    if (progressRef.current < 1) {
      progressRef.current = Math.min(1, progressRef.current + delta * 1.15);
      const t = easeOutCubic(progressRef.current);
      const flips = winner === 'me' ? 6 : 5;
      grp.rotation.x = t * Math.PI * flips;
      grp.position.y = Math.sin(t * Math.PI) * 1.1;
    }
  });

  return (
    <group ref={coinRef}>
      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.95, 0.95, 0.14, 32]} />
        <meshStandardMaterial color="#f59e0b" metalness={0.65} roughness={0.22} />
      </mesh>
      <Text position={[0, 0, 0.09]} fontSize={0.24} color="#0f172a" anchorX="center" anchorY="middle">
        YOU
      </Text>
      <Text position={[0, 0, -0.09]} rotation={[0, Math.PI, 0]} fontSize={0.2} color="#0f172a" anchorX="center" anchorY="middle">
        PARTNER
      </Text>
    </group>
  );
};
