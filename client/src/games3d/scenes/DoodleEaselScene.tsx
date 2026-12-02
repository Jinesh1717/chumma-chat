import React, { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Text } from '@react-three/drei';
import * as THREE from 'three';
import { DoodleAdapted } from '../adapters.js';

interface DoodleEaselSceneProps {
  adapted: DoodleAdapted;
}

const LetterTile3D: React.FC<{ char: string; index: number; total: number; solved: boolean }> = ({
  char,
  index,
  total,
  solved,
}) => {
  const grpRef = useRef<THREE.Group>(null);

  useFrame((state) => {
    const grp = grpRef.current;
    if (!grp) return;
    const t = state.clock.elapsedTime;
    grp.position.y = -1.15 + Math.sin(t * 2.5 + index * 0.4) * (solved ? 0.12 : 0.03);
    grp.rotation.x = solved ? Math.sin(t * 4 + index) * 0.25 : 0;
  });

  const spacing = Math.min(0.5, 4.2 / Math.max(1, total));
  const x = (index - (total - 1) / 2) * spacing;

  return (
    <group ref={grpRef} position={[x, -1.15, 0.25]}>
      <mesh>
        <boxGeometry args={[spacing * 0.85, 0.48, 0.1]} />
        <meshStandardMaterial
          color={solved ? '#10b981' : '#312e81'}
          roughness={0.3}
          metalness={0.2}
        />
      </mesh>
      <Text position={[0, 0, 0.06]} fontSize={0.26} color="#ffffff" anchorX="center" anchorY="middle">
        {char === '_' ? '•' : char}
      </Text>
    </group>
  );
};

export const DoodleEaselScene: React.FC<DoodleEaselSceneProps> = ({ adapted }) => {
  const easelRef = useRef<THREE.Group>(null);

  useFrame((state) => {
    const grp = easelRef.current;
    if (!grp) return;
    grp.rotation.y = Math.sin(state.clock.elapsedTime * 0.7) * 0.12;
  });

  return (
    <group ref={easelRef} rotation={[-0.08, 0, 0]}>
      {/* Easel legs */}
      <mesh position={[-1.1, -0.3, -0.25]} rotation={[0.12, 0, -0.18]}>
        <boxGeometry args={[0.12, 3.2, 0.12]} />
        <meshStandardMaterial color="#92400e" roughness={0.65} />
      </mesh>
      <mesh position={[1.1, -0.3, -0.25]} rotation={[0.12, 0, 0.18]}>
        <boxGeometry args={[0.12, 3.2, 0.12]} />
        <meshStandardMaterial color="#92400e" roughness={0.65} />
      </mesh>
      {/* Easel canvas backing */}
      <mesh position={[0, 0.35, 0]}>
        <boxGeometry args={[2.9, 1.9, 0.12]} />
        <meshPhysicalMaterial color="#f8fafc" roughness={0.4} clearcoat={0.25} />
      </mesh>
      <Text position={[0, 0.45, 0.08]} fontSize={0.22} color="#4f46e5" anchorX="center" anchorY="middle">
        {adapted.solved ? 'SOLVED!' : adapted.role === 'drawer' ? 'YOUR CANVAS' : 'GUESS THE DOODLE'}
      </Text>
      {adapted.tiles.map((ch, idx) => (
        <LetterTile3D
          key={`${idx}-${ch}`}
          char={ch}
          index={idx}
          total={adapted.tiles.length}
          solved={adapted.solved}
        />
      ))}
    </group>
  );
};
