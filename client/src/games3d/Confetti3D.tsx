import React, { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

interface Confetti3DProps {
  active: boolean;
  count?: number;
  origin?: [number, number, number];
}

const PALETTE = ['#4f46e5', '#f59e0b', '#10b981', '#ec4899', '#38bdf8', '#f97316'];

interface Particle {
  vx: number;
  vy: number;
  vz: number;
  rx: number;
  ry: number;
  rz: number;
  vrx: number;
  vry: number;
  vrz: number;
  px: number;
  py: number;
  pz: number;
  scale: number;
}

export const Confetti3D: React.FC<Confetti3DProps> = ({
  active,
  count = 64,
  origin = [0, 0.5, 0.5],
}) => {
  const meshRef = useRef<THREE.InstancedMesh>(null);
  const particlesRef = useRef<Particle[]>([]);
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const elapsedRef = useRef(0);

  const colors = useMemo(() => {
    const arr: THREE.Color[] = [];
    for (let i = 0; i < count; i++) {
      arr.push(new THREE.Color(PALETTE[i % PALETTE.length]));
    }
    return arr;
  }, [count]);

  useEffect(() => {
    if (!active) {
      particlesRef.current = [];
      return;
    }
    elapsedRef.current = 0;
    const next: Particle[] = [];
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.4;
      const speed = 1.6 + Math.random() * 2.8;
      next.push({
        px: origin[0],
        py: origin[1],
        pz: origin[2],
        vx: Math.cos(angle) * speed,
        vy: 2.2 + Math.random() * 2.8,
        vz: Math.sin(angle) * speed * 0.7,
        rx: Math.random() * Math.PI,
        ry: Math.random() * Math.PI,
        rz: Math.random() * Math.PI,
        vrx: (Math.random() - 0.5) * 9,
        vry: (Math.random() - 0.5) * 9,
        vrz: (Math.random() - 0.5) * 9,
        scale: 0.7 + Math.random() * 0.6,
      });
    }
    particlesRef.current = next;

    const mesh = meshRef.current;
    if (mesh) {
      for (let i = 0; i < count; i++) {
        mesh.setColorAt(i, colors[i]);
      }
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    }
  }, [active, count, origin, colors]);

  useFrame((_, delta) => {
    const mesh = meshRef.current;
    if (!mesh || !active || particlesRef.current.length === 0) return;
    if (typeof document !== 'undefined' && document.hidden) return;

    const dt = Math.min(delta, 0.05);
    elapsedRef.current += dt;
    const fade = Math.max(0, 1 - Math.max(0, elapsedRef.current - 2.2) / 1.0);

    particlesRef.current.forEach((p, idx) => {
      p.vy -= 5.8 * dt;
      p.vx *= 0.99;
      p.vz *= 0.99;
      p.px += p.vx * dt;
      p.py += p.vy * dt;
      p.pz += p.vz * dt;
      p.rx += p.vrx * dt;
      p.ry += p.vry * dt;
      p.rz += p.vrz * dt;

      dummy.position.set(p.px, p.py, p.pz);
      dummy.rotation.set(p.rx, p.ry, p.rz);
      const s = p.scale * fade;
      dummy.scale.set(s, s * 0.55, s);
      dummy.updateMatrix();
      mesh.setMatrixAt(idx, dummy.matrix);
    });

    mesh.instanceMatrix.needsUpdate = true;
  });

  if (!active) return null;

  return (
    <instancedMesh ref={meshRef} args={[undefined, undefined, count]} frustumCulled={false}>
      <boxGeometry args={[0.14, 0.08, 0.02]} />
      <meshStandardMaterial roughness={0.35} metalness={0.2} />
    </instancedMesh>
  );
};
