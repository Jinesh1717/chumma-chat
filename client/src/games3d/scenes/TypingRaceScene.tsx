import React, { useEffect, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Text } from '@react-three/drei';
import * as THREE from 'three';
import { TypingRaceAdapted } from '../adapters.js';
import { damp, triggerJuiceCue } from '../gameJuice.js';

interface TypingRaceSceneProps {
  adapted: TypingRaceAdapted;
}

const TRACK_LEN = 4.6;
const START_X = -TRACK_LEN / 2;

const RacerOrb: React.FC<{ progress: number; y: number; color: string; label: string }> = ({
  progress,
  y,
  color,
  label,
}) => {
  const grpRef = useRef<THREE.Group>(null);
  const trailRef = useRef<THREE.Mesh>(null);

  useFrame((state, delta) => {
    const grp = grpRef.current;
    if (!grp) return;
    const targetX = START_X + TRACK_LEN * progress;
    grp.position.x = damp(grp.position.x, targetX, 10, delta);
    grp.position.y = y + Math.sin(state.clock.elapsedTime * 5) * 0.04;
    if (trailRef.current) {
      const len = Math.max(0.05, (grp.position.x - START_X));
      trailRef.current.scale.x = len;
      trailRef.current.position.x = START_X + len / 2;
    }
  });

  return (
    <group>
      {/* Lane rail */}
      <mesh position={[0, y, -0.08]}>
        <boxGeometry args={[TRACK_LEN, 0.08, 0.05]} />
        <meshStandardMaterial color="#1e293b" />
      </mesh>
      {/* Speed trail */}
      <mesh ref={trailRef} position={[START_X, y, -0.02]}>
        <boxGeometry args={[1, 0.12, 0.04]} />
        <meshStandardMaterial color={color} emissive={color} emissiveIntensity={0.45} transparent opacity={0.65} />
      </mesh>
      {/* Racer */}
      <group ref={grpRef} position={[START_X, y, 0.08]}>
        <mesh rotation={[0, 0, -Math.PI / 2]}>
          <coneGeometry args={[0.2, 0.44, 16]} />
          <meshStandardMaterial color={color} roughness={0.25} metalness={0.3} />
        </mesh>
        <Text position={[-0.45, 0.3, 0]} fontSize={0.14} color="#f8fafc" anchorX="center" anchorY="middle">
          {label}
        </Text>
      </group>
    </group>
  );
};

export const TypingRaceScene: React.FC<TypingRaceSceneProps> = ({ adapted }) => {
  useEffect(() => {
    if (adapted.winnerType === 'me') triggerJuiceCue('win');
  }, [adapted.winnerType]);

  return (
    <group>
      {/* Finish Gate */}
      <mesh position={[TRACK_LEN / 2 + 0.08, 0, 0]}>
        <boxGeometry args={[0.1, 2.2, 0.2]} />
        <meshStandardMaterial color="#10b981" emissive="#059669" emissiveIntensity={0.5} />
      </mesh>
      <RacerOrb progress={adapted.myProgress} y={0.55} color="#6366f1" label="YOU" />
      <RacerOrb progress={adapted.partnerProgress} y={-0.55} color="#f59e0b" label="PARTNER" />
    </group>
  );
};
