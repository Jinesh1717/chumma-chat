import React, { useMemo, useRef, useEffect } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import {
  TERRAIN_SIZE,
  WATER_LEVEL,
  getTerrainHeight,
  mulberry32,
  TimePalette,
} from './terrainMath.js';

interface IdukkiTerrainProps {
  palette: TimePalette;
}

export const IdukkiTerrain: React.FC<IdukkiTerrainProps> = ({ palette }) => {
  const waterRef = useRef<THREE.Mesh>(null);
  const treesRef = useRef<THREE.InstancedMesh>(null);
  const cloudsRef = useRef<THREE.Group>(null);
  const damLightRef = useRef<THREE.Mesh>(null);
  const firefliesRef = useRef<THREE.Points>(null);

  // 1. Procedural low-poly heightfield terrain with vertex colors
  const terrainGeo = useMemo(() => {
    const geo = new THREE.PlaneGeometry(TERRAIN_SIZE, TERRAIN_SIZE, 96, 96);
    geo.rotateX(-Math.PI / 2);

    const pos = geo.attributes.position;
    const colors = new Float32Array(pos.count * 3);

    const cValley = new THREE.Color('#15803d');
    const cHill = new THREE.Color('#166534');
    const cRock = new THREE.Color('#64748b');
    const cMist = new THREE.Color('#cbd5e1');
    const cSand = new THREE.Color('#854d0e');

    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i);
      const y = getTerrainHeight(x, z);
      pos.setY(i, y);

      let col = cHill;
      if (y < WATER_LEVEL + 0.15) col = cSand;
      else if (y < 2.2) col = cValley;
      else if (y < 4.5) col = cHill;
      else if (y < 6.4) col = cRock;
      else col = cMist;

      colors[i * 3] = col.r;
      colors[i * 3 + 1] = col.g;
      colors[i * 3 + 2] = col.b;
    }

    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geo.computeVertexNormals();
    return geo;
  }, []);

  // 2. Reservoir water geometry
  const waterGeo = useMemo(() => {
    const geo = new THREE.PlaneGeometry(TERRAIN_SIZE, TERRAIN_SIZE, 36, 36);
    geo.rotateX(-Math.PI / 2);
    return geo;
  }, []);

  // 3. Stylized Idukki Arch Dam geometry
  const damGeo = useMemo(() => {
    const shape = new THREE.Shape();
    const outerR = 6.2;
    const innerR = 5.3;
    const startA = -0.65;
    const endA = 0.65;
    shape.absarc(0, 0, outerR, startA, endA, false);
    shape.absarc(0, 0, innerR, endA, startA, true);
    shape.closePath();

    const geo = new THREE.ExtrudeGeometry(shape, {
      depth: 2.8,
      bevelEnabled: false,
      curveSegments: 20,
    });
    geo.rotateX(-Math.PI / 2);
    return geo;
  }, []);

  // 4. Instanced low-poly trees (< 300 instances)
  const treeTransforms = useMemo(() => {
    const rng = mulberry32(9911);
    const list: Array<{ x: number; y: number; z: number; scale: number }> = [];
    for (let i = 0; i < 650 && list.length < 260; i++) {
      const x = (rng() - 0.5) * (TERRAIN_SIZE - 4);
      const z = (rng() - 0.5) * (TERRAIN_SIZE - 4);
      const y = getTerrainHeight(x, z);
      if (y > WATER_LEVEL + 0.5 && y < 4.3) {
        list.push({ x, y, z, scale: 0.75 + rng() * 0.65 });
      }
    }
    return list;
  }, []);

  useEffect(() => {
    if (!treesRef.current) return;
    const dummy = new THREE.Object3D();
    treeTransforms.forEach((t, idx) => {
      dummy.position.set(t.x, t.y + 0.45 * t.scale, t.z);
      dummy.scale.setScalar(t.scale);
      dummy.rotation.y = idx * 0.7;
      dummy.updateMatrix();
      treesRef.current!.setMatrixAt(idx, dummy.matrix);
    });
    treesRef.current.instanceMatrix.needsUpdate = true;
  }, [treeTransforms]);

  // 5. Night fireflies
  const fireflyGeo = useMemo(() => {
    const rng = mulberry32(4422);
    const count = 90;
    const positions = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const x = (rng() - 0.5) * (TERRAIN_SIZE - 6);
      const z = (rng() - 0.5) * (TERRAIN_SIZE - 6);
      const y = Math.max(WATER_LEVEL + 0.6, getTerrainHeight(x, z)) + 0.5 + rng() * 1.5;
      positions[i * 3] = x;
      positions[i * 3 + 1] = y;
      positions[i * 3 + 2] = z;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    return geo;
  }, []);

  // Dispose geometries on unmount
  useEffect(() => {
    return () => {
      terrainGeo.dispose();
      waterGeo.dispose();
      damGeo.dispose();
      fireflyGeo.dispose();
    };
  }, [terrainGeo, waterGeo, damGeo, fireflyGeo]);

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();

    // Subtle water waves
    if (waterRef.current) {
      const pos = waterRef.current.geometry.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        const x = pos.getX(i);
        const z = pos.getZ(i);
        pos.setY(i, Math.sin(x * 0.6 + t * 1.4) * 0.04 + Math.cos(z * 0.5 + t * 1.1) * 0.04);
      }
      pos.needsUpdate = true;
    }

    // Drifting clouds
    if (cloudsRef.current) {
      cloudsRef.current.position.x = Math.sin(t * 0.08) * 3.5;
    }

    // Pulsing dam beacon
    if (damLightRef.current) {
      const mat = damLightRef.current.material as THREE.MeshStandardMaterial;
      const base = palette.isNight ? 2.2 : 0.9;
      mat.emissiveIntensity = base + Math.sin(t * 3) * 0.5;
    }

    // Night fireflies drift
    if (firefliesRef.current && palette.isNight) {
      firefliesRef.current.position.y = Math.sin(t * 0.9) * 0.25;
    }
  });

  return (
    <group>
      {/* Terrain */}
      <mesh geometry={terrainGeo} receiveShadow castShadow>
        <meshStandardMaterial vertexColors flatShading roughness={0.9} metalness={0.05} />
      </mesh>

      {/* Valley Reservoir Water */}
      <mesh ref={waterRef} geometry={waterGeo} position={[0, WATER_LEVEL, 0]} receiveShadow>
        <meshStandardMaterial
          color={palette.isNight ? '#0369a1' : '#0ea5e9'}
          transparent
          opacity={0.78}
          roughness={0.18}
          metalness={0.25}
          flatShading
        />
      </mesh>

      {/* Stylized Idukki Arch Dam */}
      <group position={[0.8, -0.3, 4.2]} rotation={[0, Math.PI, 0]}>
        <mesh geometry={damGeo} castShadow receiveShadow>
          <meshStandardMaterial color="#cbd5e1" roughness={0.7} flatShading />
        </mesh>
        <mesh ref={damLightRef} position={[0, 3.0, 5.75]}>
          <sphereGeometry args={[0.18, 8, 8]} />
          <meshStandardMaterial color="#f43f5e" emissive="#f43f5e" emissiveIntensity={1.5} />
        </mesh>
      </group>

      {/* Instanced Low-Poly Trees */}
      <instancedMesh
        ref={treesRef}
        args={[undefined, undefined, treeTransforms.length]}
        castShadow
      >
        <coneGeometry args={[0.35, 1.1, 5]} />
        <meshStandardMaterial color="#14532d" flatShading roughness={0.85} />
      </instancedMesh>

      {/* Drifting Low-Poly Clouds */}
      <group ref={cloudsRef} position={[0, 9.5, -6]}>
        {[
          [-10, 0, -2, 1.4],
          [-2, 0.8, 3, 1.1],
          [8, -0.3, -1, 1.5],
          [13, 0.5, 4, 1.0],
        ].map(([cx, cy, cz, cs], i) => (
          <mesh key={i} position={[cx, cy, cz]} scale={cs}>
            <dodecahedronGeometry args={[1.1, 0]} />
            <meshStandardMaterial
              color="#ffffff"
              transparent
              opacity={palette.isNight ? 0.25 : 0.72}
              flatShading
            />
          </mesh>
        ))}
      </group>

      {/* Night Fireflies */}
      {palette.isNight && (
        <points ref={firefliesRef} geometry={fireflyGeo}>
          <pointsMaterial color="#fde047" size={0.16} transparent opacity={0.85} />
        </points>
      )}
    </group>
  );
};
