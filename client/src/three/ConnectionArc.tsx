import React, { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { QuadraticBezierLine } from '@react-three/drei';
import { getPinPosition } from './terrainMath.js';
import { ConnectionPhase } from '../hooks/useConnectionSequence.js';

interface ConnectionArcProps {
  mySeed?: number;
  partnerSeed?: number;
  phase: ConnectionPhase;
}

export const ConnectionArc: React.FC<ConnectionArcProps> = ({
  mySeed,
  partnerSeed,
  phase,
}) => {
  const particle1Ref = useRef<THREE.Mesh>(null);
  const particle2Ref = useRef<THREE.Mesh>(null);
  const progressRef = useRef(0);

  const visible = phase === 'linking' || phase === 'diving';

  const { start, mid, end, curve } = useMemo(() => {
    const s = mySeed ? getPinPosition(mySeed) : ([-6, 2, 2] as [number, number, number]);
    const e = partnerSeed ? getPinPosition(partnerSeed) : ([6, 2, -2] as [number, number, number]);
    const startVec = new THREE.Vector3(s[0], s[1] + 0.7, s[2]);
    const endVec = new THREE.Vector3(e[0], e[1] + 0.7, e[2]);
    const midVec = startVec
      .clone()
      .add(endVec)
      .multiplyScalar(0.5);
    // Peak high above the valley/dam
    midVec.y = Math.max(startVec.y, endVec.y) + 7.5;

    return {
      start: [startVec.x, startVec.y, startVec.z] as [number, number, number],
      mid: [midVec.x, midVec.y, midVec.z] as [number, number, number],
      end: [endVec.x, endVec.y, endVec.z] as [number, number, number],
      curve: new THREE.QuadraticBezierCurve3(startVec, midVec, endVec),
    };
  }, [mySeed, partnerSeed]);

  useFrame((_, delta) => {
    if (!visible) {
      progressRef.current = 0;
      return;
    }

    progressRef.current = (progressRef.current + delta * 0.85) % 1;
    const t1 = progressRef.current;
    const t2 = (progressRef.current + 0.5) % 1;

    if (particle1Ref.current) {
      particle1Ref.current.position.copy(curve.getPoint(t1));
    }
    if (particle2Ref.current) {
      particle2Ref.current.position.copy(curve.getPoint(t2));
    }
  });

  if (!visible) return null;

  return (
    <group>
      <QuadraticBezierLine
        start={start}
        mid={mid}
        end={end}
        color="#6366f1"
        lineWidth={3}
        dashed
        dashScale={6}
        dashSize={1.5}
        gapSize={0.5}
      />
      <mesh ref={particle1Ref}>
        <sphereGeometry args={[0.24, 10, 10]} />
        <meshBasicMaterial color="#a5b4fc" />
      </mesh>
      <mesh ref={particle2Ref}>
        <sphereGeometry args={[0.2, 10, 10]} />
        <meshBasicMaterial color="#34d399" />
      </mesh>
    </group>
  );
};
