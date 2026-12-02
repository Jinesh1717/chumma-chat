import React, { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Text } from '@react-three/drei';
import * as THREE from 'three';
import { TwoTruthsAdapted } from '../adapters.js';
import { damp, triggerJuiceCue } from '../gameJuice.js';

interface TwoTruthsSceneProps {
  adapted: TwoTruthsAdapted;
  onGuessIndex?: (idx: number) => void;
}

const StatementCard3D: React.FC<{
  index: number;
  text: string;
  x: number;
  selected: boolean;
  isLie: boolean;
  revealed: boolean;
  onSelect?: () => void;
}> = ({ index, text, x, selected, isLie, revealed, onSelect }) => {
  const grpRef = useRef<THREE.Group>(null);

  useFrame((_, delta) => {
    if (!grpRef.current) return;
    const targetRot = revealed ? Math.PI : 0;
    grpRef.current.rotation.y = damp(grpRef.current.rotation.y, targetRot, 8, delta);
    grpRef.current.position.z = damp(grpRef.current.position.z, selected ? 0.28 : 0, 10, delta);
  });

  const color = revealed
    ? isLie
      ? '#ef4444'
      : '#10b981'
    : selected
      ? '#6366f1'
      : '#334155';

  return (
    <group
      ref={grpRef}
      position={[x, 0.35, 0]}
      onClick={() => {
        triggerJuiceCue('flip');
        onSelect?.();
      }}
    >
      <mesh>
        <boxGeometry args={[1.4, 1.5, 0.12]} />
        <meshPhysicalMaterial color={color} roughness={0.3} clearcoat={0.5} />
      </mesh>
      <Text position={[0, 0.45, 0.08]} fontSize={0.22} color="#f8fafc" anchorX="center" anchorY="middle">
        {`#${index + 1}`}
      </Text>
      <Text
        position={[0, -0.1, 0.08]}
        fontSize={0.11}
        maxWidth={1.15}
        color="#e2e8f0"
        anchorX="center"
        anchorY="middle"
        textAlign="center"
      >
        {text.slice(0, 36)}
      </Text>
    </group>
  );
};

export const TwoTruthsScene: React.FC<TwoTruthsSceneProps> = ({ adapted, onGuessIndex }) => {
  const needleRef = useRef<THREE.Mesh>(null);

  useFrame((state, delta) => {
    if (!needleRef.current) return;
    const targetRot = adapted.revealed
      ? adapted.guessedIndex === adapted.lieIndex
        ? 0.9
        : -0.9
      : Math.sin(state.clock.elapsedTime * 5) * 0.35;
    needleRef.current.rotation.z = damp(needleRef.current.rotation.z, targetRot, 8, delta);
  });

  return (
    <group>
      {adapted.statements.map((stmt, idx) => (
        <StatementCard3D
          key={idx}
          index={idx}
          text={stmt}
          x={(idx - 1) * 1.6}
          selected={adapted.guessedIndex === idx}
          isLie={adapted.lieIndex === idx}
          revealed={adapted.revealed}
          onSelect={() => onGuessIndex?.(idx)}
        />
      ))}

      {/* Lie detector gauge */}
      <group position={[0, -1.15, 0]}>
        <mesh>
          <torusGeometry args={[0.55, 0.06, 12, 24, Math.PI]} />
          <meshStandardMaterial color="#475569" />
        </mesh>
        <mesh ref={needleRef} position={[0, 0, 0.05]}>
          <boxGeometry args={[0.05, 0.48, 0.04]} />
          <meshStandardMaterial color="#f59e0b" emissive="#d97706" emissiveIntensity={0.4} />
        </mesh>
      </group>
    </group>
  );
};
