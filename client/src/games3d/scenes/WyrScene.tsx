import React, { useEffect, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Text } from '@react-three/drei';
import * as THREE from 'three';
import { WyrAdapted } from '../adapters.js';
import { damp, triggerJuiceCue } from '../gameJuice.js';

interface WyrSceneProps {
  adapted: WyrAdapted;
  onPick?: (choice: 'A' | 'B') => void;
}

const OptionCard3D: React.FC<{
  label: string;
  side: 'A' | 'B';
  x: number;
  selected: boolean;
  matched: boolean;
  onSelect?: () => void;
}> = ({ label, side, x, selected, matched, onSelect }) => {
  const grpRef = useRef<THREE.Group>(null);

  useFrame((state, delta) => {
    const grp = grpRef.current;
    if (!grp) return;
    const targetZ = selected ? 0.35 : 0;
    const targetRotY = side === 'A' ? 0.12 : -0.12;
    grp.position.z = damp(grp.position.z, targetZ, 10, delta);
    grp.rotation.y = damp(grp.rotation.y, selected ? 0 : targetRotY, 8, delta);
    grp.position.y = Math.sin(state.clock.elapsedTime * 2 + (side === 'A' ? 0 : 1.5)) * 0.06;
  });

  const color = matched ? '#10b981' : selected ? '#6366f1' : side === 'A' ? '#334155' : '#475569';

  return (
    <group
      ref={grpRef}
      position={[x, 0.15, 0]}
      onClick={() => onSelect?.()}
    >
      <mesh>
        <boxGeometry args={[2.1, 1.8, 0.14]} />
        <meshPhysicalMaterial color={color} roughness={0.28} clearcoat={0.55} />
      </mesh>
      <Text position={[0, 0.45, 0.09]} fontSize={0.28} color="#f8fafc" anchorX="center" anchorY="middle">
        {side}
      </Text>
      <Text
        position={[0, -0.1, 0.09]}
        fontSize={0.14}
        maxWidth={1.75}
        color="#e2e8f0"
        anchorX="center"
        anchorY="middle"
        textAlign="center"
      >
        {label.slice(0, 48)}
      </Text>
    </group>
  );
};

export const WyrScene: React.FC<WyrSceneProps> = ({ adapted, onPick }) => {
  const beamRef = useRef<THREE.Mesh>(null);

  useEffect(() => {
    if (adapted.matched) triggerJuiceCue('win');
  }, [adapted.matched]);

  useFrame((state) => {
    if (beamRef.current) {
      const pulse = 1 + Math.sin(state.clock.elapsedTime * 7) * 0.25;
      beamRef.current.scale.set(1, pulse, pulse);
    }
  });

  const fillRatio = Math.min(1, 0.2 + adapted.matchStreak * 0.2);

  return (
    <group>
      <OptionCard3D
        label={adapted.optionA}
        side="A"
        x={-1.35}
        selected={adapted.myPick === 'A'}
        matched={adapted.matched && adapted.myPick === 'A'}
        onSelect={() => {
          triggerJuiceCue('pop');
          onPick?.('A');
        }}
      />
      <OptionCard3D
        label={adapted.optionB}
        side="B"
        x={1.35}
        selected={adapted.myPick === 'B'}
        matched={adapted.matched && adapted.myPick === 'B'}
        onSelect={() => {
          triggerJuiceCue('pop');
          onPick?.('B');
        }}
      />

      {/* Connecting light beam on match */}
      {adapted.matched && (
        <mesh ref={beamRef} position={[0, 0.15, 0.25]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.06, 0.06, 2.4, 12]} />
          <meshBasicMaterial color="#34d399" transparent opacity={0.85} />
        </mesh>
      )}

      {/* Match streak gauge */}
      <mesh position={[0, -1.25, 0]}>
        <boxGeometry args={[3.4, 0.2, 0.12]} />
        <meshStandardMaterial color="#1e293b" />
      </mesh>
      <mesh position={[-1.7 + (3.4 * fillRatio) / 2, -1.25, 0.04]}>
        <boxGeometry args={[3.4 * fillRatio, 0.14, 0.14]} />
        <meshStandardMaterial color="#10b981" emissive="#059669" emissiveIntensity={0.4} />
      </mesh>
    </group>
  );
};
