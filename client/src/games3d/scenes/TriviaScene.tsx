import React, { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Text } from '@react-three/drei';
import * as THREE from 'three';
import { TriviaAdapted } from '../adapters.js';
import { damp, triggerJuiceCue } from '../gameJuice.js';

interface TriviaSceneProps {
  adapted: TriviaAdapted;
  onSelectAnswer?: (index: number) => void;
}

const AnswerTile3D: React.FC<{
  index: number;
  label: string;
  x: number;
  y: number;
  selected: boolean;
  isCorrect: boolean | null;
  onSelect?: () => void;
}> = ({ index, label, x, y, selected, isCorrect, onSelect }) => {
  const meshRef = useRef<THREE.Mesh>(null);

  useFrame((_, delta) => {
    if (!meshRef.current) return;
    const targetZ = selected ? 0.3 : 0;
    meshRef.current.position.z = damp(meshRef.current.position.z, targetZ, 12, delta);
  });

  const color =
    isCorrect === true
      ? '#10b981'
      : isCorrect === false && selected
        ? '#ef4444'
        : selected
          ? '#6366f1'
          : '#334155';

  return (
    <group
      position={[x, y, 0]}
      onClick={() => {
        triggerJuiceCue('pop');
        onSelect?.();
      }}
    >
      <mesh ref={meshRef}>
        <boxGeometry args={[2.0, 0.72, 0.14]} />
        <meshPhysicalMaterial color={color} roughness={0.3} clearcoat={0.5} />
      </mesh>
      <Text position={[-0.75, 0, 0.1]} fontSize={0.2} color="#f8fafc" anchorX="center" anchorY="middle">
        {String.fromCharCode(65 + index)}
      </Text>
      <Text
        position={[0.15, 0, 0.1]}
        fontSize={0.13}
        maxWidth={1.35}
        color="#e2e8f0"
        anchorX="center"
        anchorY="middle"
      >
        {label.slice(0, 26)}
      </Text>
    </group>
  );
};

export const TriviaScene: React.FC<TriviaSceneProps> = ({ adapted, onSelectAnswer }) => {
  const ringRef = useRef<THREE.Mesh>(null);

  useFrame((_, delta) => {
    if (ringRef.current) {
      ringRef.current.rotation.z -= delta * 1.4;
      const s = 0.75 + adapted.timeRatio * 0.25;
      ringRef.current.scale.set(s, s, 1);
    }
  });

  const totalScore = Math.max(1, adapted.myScore + adapted.partnerScore);
  const myRatio = adapted.myScore / totalScore;

  return (
    <group>
      {/* Spinning Timer Ring */}
      <mesh ref={ringRef} position={[0, 1.32, 0]}>
        <torusGeometry args={[0.36, 0.06, 12, 32]} />
        <meshStandardMaterial
          color={adapted.timeRatio < 0.25 ? '#ef4444' : '#6366f1'}
          emissive="#4f46e5"
          emissiveIntensity={0.35}
        />
      </mesh>
      <Text position={[0, 1.32, 0.05]} fontSize={0.18} color="#f8fafc" anchorX="center" anchorY="middle">
        {`R${adapted.round}`}
      </Text>

      {/* 4 Popping Answer Tiles */}
      {adapted.options.map((opt, idx) => {
        const col = idx % 2;
        const row = Math.floor(idx / 2);
        const x = col === 0 ? -1.12 : 1.12;
        const y = row === 0 ? 0.35 : -0.5;
        const isCorrect =
          adapted.correctIndex === null ? null : adapted.correctIndex === idx;
        return (
          <AnswerTile3D
            key={idx}
            index={idx}
            label={opt}
            x={x}
            y={y}
            selected={adapted.myAnswer === idx}
            isCorrect={isCorrect}
            onSelect={() => onSelectAnswer?.(idx)}
          />
        );
      })}

      {/* Score Tug-of-War Bar */}
      <mesh position={[0, -1.25, 0]}>
        <boxGeometry args={[4.0, 0.18, 0.1]} />
        <meshStandardMaterial color="#f59e0b" />
      </mesh>
      <mesh position={[-2.0 + (4.0 * myRatio) / 2, -1.25, 0.03]}>
        <boxGeometry args={[Math.max(0.1, 4.0 * myRatio), 0.2, 0.12]} />
        <meshStandardMaterial color="#6366f1" />
      </mesh>
    </group>
  );
};
