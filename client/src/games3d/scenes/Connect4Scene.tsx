import React, { useEffect, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { Connect4Adapted } from '../adapters.js';
import { computeCameraShake, easeOutBounce, triggerJuiceCue } from '../gameJuice.js';

interface Connect4SceneProps {
  adapted: Connect4Adapted;
  onDropColumn?: (col: number) => void;
}

const COL_SPACING = 0.68;
const ROW_SPACING = 0.62;

const Disc3D: React.FC<{
  targetX: number;
  targetY: number;
  owner: 1 | 2;
  isWinning: boolean;
}> = ({ targetX, targetY, owner, isWinning }) => {
  const meshRef = useRef<THREE.Mesh>(null);
  const progressRef = useRef(0);

  useEffect(() => {
    progressRef.current = 0;
  }, [targetX, targetY]);

  useFrame((state, delta) => {
    const mesh = meshRef.current;
    if (!mesh) return;
    if (progressRef.current < 1) {
      progressRef.current = Math.min(1, progressRef.current + delta * 2.2);
      const eased = easeOutBounce(progressRef.current);
      const startY = 2.6;
      mesh.position.y = startY + (targetY - startY) * eased;
    } else {
      mesh.position.y = targetY;
    }

    if (isWinning) {
      mesh.rotation.y += delta * 3.2;
      const pulse = 1 + Math.sin(state.clock.elapsedTime * 6) * 0.08;
      mesh.scale.set(pulse, pulse, pulse);
    } else {
      mesh.rotation.y = 0;
      mesh.scale.set(1, 1, 1);
    }
  });

  const color = owner === 1 ? '#6366f1' : '#f59e0b';
  const emissive = isWinning ? (owner === 1 ? '#4f46e5' : '#d97706') : '#000000';

  return (
    <mesh ref={meshRef} position={[targetX, 2.6, 0.06]} rotation={[Math.PI / 2, 0, 0]}>
      <cylinderGeometry args={[0.25, 0.25, 0.14, 24]} />
      <meshStandardMaterial
        color={color}
        emissive={emissive}
        emissiveIntensity={isWinning ? 0.65 : 0.12}
        roughness={0.25}
        metalness={0.35}
      />
    </mesh>
  );
};

export const Connect4Scene: React.FC<Connect4SceneProps> = ({ adapted, onDropColumn }) => {
  const [hoveredCol, setHoveredCol] = useState<number | null>(null);
  const groupRef = useRef<THREE.Group>(null);
  const lastFilledCountRef = useRef(0);
  const shakeTimeRef = useRef(-1);

  const filledCount = adapted.cells.filter((c) => c.owner !== 0).length;

  useEffect(() => {
    if (filledCount > lastFilledCountRef.current) {
      shakeTimeRef.current = 0;
      triggerJuiceCue('drop');
    }
    lastFilledCountRef.current = filledCount;
  }, [filledCount]);

  useEffect(() => {
    if (adapted.winnerType === 'me') {
      triggerJuiceCue('win');
    }
  }, [adapted.winnerType]);

  useFrame((_, delta) => {
    const grp = groupRef.current;
    if (!grp) return;
    if (shakeTimeRef.current >= 0) {
      shakeTimeRef.current += delta;
      const [sx, sy, sz] = computeCameraShake(shakeTimeRef.current, 0.22, 0.06);
      grp.position.set(sx, sy, sz);
      if (shakeTimeRef.current >= 0.22) shakeTimeRef.current = -1;
    } else {
      grp.position.set(0, 0, 0);
    }
  });

  return (
    <group ref={groupRef}>
      {/* Glossy 3D Board Frame */}
      <mesh position={[0, 0, -0.06]}>
        <boxGeometry args={[5.15, 4.15, 0.22]} />
        <meshPhysicalMaterial
          color="#1e293b"
          roughness={0.22}
          metalness={0.18}
          clearcoat={0.7}
          transparent
          opacity={0.92}
        />
      </mesh>

      {/* Column Hover Beam & Click Hitboxes */}
      {Array.from({ length: 7 }).map((_, col) => {
        const x = (col - 3) * COL_SPACING;
        const isHovered = hoveredCol === col && adapted.isMyTurn;
        return (
          <group key={`col-${col}`}>
            {isHovered && (
              <mesh position={[x, 0, 0.02]}>
                <boxGeometry args={[0.56, 4.0, 0.05]} />
                <meshBasicMaterial color="#818cf8" transparent opacity={0.18} />
              </mesh>
            )}
            <mesh
              position={[x, 0, 0.2]}
              onPointerOver={() => setHoveredCol(col)}
              onPointerOut={() => setHoveredCol((prev) => (prev === col ? null : prev))}
              onClick={() => {
                if (adapted.isMyTurn) onDropColumn?.(col);
              }}
            >
              <boxGeometry args={[0.62, 4.1, 0.1]} />
              <meshBasicMaterial transparent opacity={0} />
            </mesh>
          </group>
        );
      })}

      {/* Board Slots & Dropped Discs */}
      {adapted.cells.map((cell) => {
        const x = (cell.col - 3) * COL_SPACING;
        const y = (2.5 - cell.row) * ROW_SPACING;
        return (
          <group key={`${cell.row}-${cell.col}`}>
            <mesh position={[x, y, 0.06]} rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[0.26, 0.26, 0.04, 20]} />
              <meshStandardMaterial color="#0f172a" roughness={0.6} />
            </mesh>
            {cell.owner !== 0 && (
              <Disc3D
                targetX={x}
                targetY={y}
                owner={cell.owner}
                isWinning={cell.isWinning}
              />
            )}
          </group>
        );
      })}
    </group>
  );
};
