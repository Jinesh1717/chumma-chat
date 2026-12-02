import React, { useEffect, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Text } from '@react-three/drei';
import * as THREE from 'three';
import { RpsAdapted, TicTacToeAdapted } from '../adapters.js';
import { easeOutBack, triggerJuiceCue } from '../gameJuice.js';

const SpringPiece: React.FC<{ symbol: 'X' | 'O'; x: number; y: number; winning: boolean }> = ({
  symbol,
  x,
  y,
  winning,
}) => {
  const grpRef = useRef<THREE.Group>(null);
  const progressRef = useRef(0);

  useEffect(() => {
    progressRef.current = 0;
  }, [symbol]);

  useFrame((state, delta) => {
    if (!grpRef.current) return;
    if (progressRef.current < 1) {
      progressRef.current = Math.min(1, progressRef.current + delta * 3.5);
    }
    const s = easeOutBack(progressRef.current) * (winning ? 1 + Math.sin(state.clock.elapsedTime * 6) * 0.08 : 1);
    grpRef.current.scale.set(s, s, s);
  });

  return (
    <group ref={grpRef} position={[x, y, 0.14]}>
      {symbol === 'O' ? (
        <mesh>
          <torusGeometry args={[0.28, 0.08, 12, 24]} />
          <meshStandardMaterial
            color="#f59e0b"
            emissive={winning ? '#d97706' : '#000000'}
            emissiveIntensity={0.5}
          />
        </mesh>
      ) : (
        <group>
          <mesh rotation={[0, 0, Math.PI / 4]}>
            <boxGeometry args={[0.68, 0.14, 0.12]} />
            <meshStandardMaterial
              color="#6366f1"
              emissive={winning ? '#4f46e5' : '#000000'}
              emissiveIntensity={0.5}
            />
          </mesh>
          <mesh rotation={[0, 0, -Math.PI / 4]}>
            <boxGeometry args={[0.68, 0.14, 0.12]} />
            <meshStandardMaterial
              color="#6366f1"
              emissive={winning ? '#4f46e5' : '#000000'}
              emissiveIntensity={0.5}
            />
          </mesh>
        </group>
      )}
    </group>
  );
};

export const TicTacToeScene: React.FC<{
  adapted: TicTacToeAdapted;
  onSelectCell?: (index: number) => void;
}> = ({ adapted, onSelectCell }) => {
  const winSet = new Set(adapted.winningLine);

  useEffect(() => {
    if (adapted.winnerType === 'me') triggerJuiceCue('win');
  }, [adapted.winnerType]);

  return (
    <group>
      {/* 3x3 Glass Grid */}
      <mesh position={[0, 0, -0.05]}>
        <boxGeometry args={[3.3, 3.3, 0.1]} />
        <meshPhysicalMaterial color="#1e293b" roughness={0.2} clearcoat={0.6} transparent opacity={0.8} />
      </mesh>
      {[-0.55, 0.55].map((offset, idx) => (
        <React.Fragment key={idx}>
          <mesh position={[offset, 0, 0.04]}>
            <boxGeometry args={[0.06, 3.0, 0.06]} />
            <meshStandardMaterial color="#64748b" />
          </mesh>
          <mesh position={[0, offset, 0.04]}>
            <boxGeometry args={[3.0, 0.06, 0.06]} />
            <meshStandardMaterial color="#64748b" />
          </mesh>
        </React.Fragment>
      ))}

      {adapted.board.map((cell, idx) => {
        const col = idx % 3;
        const row = Math.floor(idx / 3);
        const x = (col - 1) * 1.08;
        const y = (1 - row) * 1.08;
        return (
          <group
            key={idx}
            onClick={() => {
              if (!cell && adapted.isMyTurn) {
                triggerJuiceCue('pop');
                onSelectCell?.(idx);
              }
            }}
          >
            <mesh position={[x, y, 0.02]}>
              <boxGeometry args={[0.92, 0.92, 0.06]} />
              <meshBasicMaterial transparent opacity={0} />
            </mesh>
            {cell && <SpringPiece symbol={cell} x={x} y={y} winning={winSet.has(idx)} />}
          </group>
        );
      })}
    </group>
  );
};

const RPS_EMOJI: Record<'rock' | 'paper' | 'scissors', string> = {
  rock: '🪨',
  paper: '📄',
  scissors: '✂️',
};

export const RpsScene: React.FC<{ adapted: RpsAdapted }> = ({ adapted }) => {
  const leftRef = useRef<THREE.Group>(null);
  const rightRef = useRef<THREE.Group>(null);

  useEffect(() => {
    if (adapted.winnerType === 'me') triggerJuiceCue('win');
  }, [adapted.winnerType]);

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    const bounce = adapted.phase === 'choosing' ? Math.sin(t * 7) * 0.14 : 0;
    if (leftRef.current) leftRef.current.position.y = 0.25 + bounce;
    if (rightRef.current) rightRef.current.position.y = 0.25 - bounce;
  });

  return (
    <group>
      <group ref={leftRef} position={[-1.2, 0.25, 0]}>
        <mesh>
          <cylinderGeometry args={[0.68, 0.68, 0.18, 28]} />
          <meshPhysicalMaterial color="#4f46e5" roughness={0.25} clearcoat={0.6} />
        </mesh>
        <Text position={[0, 0.04, 0.12]} fontSize={0.46} anchorX="center" anchorY="middle">
          {adapted.myChoice ? RPS_EMOJI[adapted.myChoice] : '❔'}
        </Text>
        <Text position={[0, -0.88, 0]} fontSize={0.16} color="#e2e8f0" anchorX="center" anchorY="middle">
          {`YOU: ${adapted.myScore}`}
        </Text>
      </group>

      <Text position={[0, 0.25, 0]} fontSize={0.24} color="#94a3b8" anchorX="center" anchorY="middle">
        VS
      </Text>

      <group ref={rightRef} position={[1.2, 0.25, 0]}>
        <mesh>
          <cylinderGeometry args={[0.68, 0.68, 0.18, 28]} />
          <meshPhysicalMaterial color="#f59e0b" roughness={0.25} clearcoat={0.6} />
        </mesh>
        <Text position={[0, 0.04, 0.12]} fontSize={0.46} anchorX="center" anchorY="middle">
          {adapted.partnerChoice ? RPS_EMOJI[adapted.partnerChoice] : '❔'}
        </Text>
        <Text position={[0, -0.88, 0]} fontSize={0.16} color="#e2e8f0" anchorX="center" anchorY="middle">
          {`PARTNER: ${adapted.partnerScore}`}
        </Text>
      </group>
    </group>
  );
};
