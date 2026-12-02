import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { IdukkiTerrain } from './IdukkiTerrain.js';
import { UserPins } from './UserPins.js';
import { ConnectionArc } from './ConnectionArc.js';
import { IdukkiMap2DFallback } from './IdukkiMap2DFallback.js';
import { getIstTimePalette, getPinPosition } from './terrainMath.js';
import { ConnectionPhase } from '../hooks/useConnectionSequence.js';

export interface IdukkiMapProps {
  pins: Array<{ seed: number }>;
  mySeed?: number;
  myEmoji?: string;
  partnerSeed?: number;
  partnerEmoji?: string;
  phase: ConnectionPhase;
  reduceEffects: boolean;
}

function isLowEndOrNoWebGL(): boolean {
  if (typeof window === 'undefined') return true;
  const nav = navigator as Navigator & { deviceMemory?: number };
  if (typeof nav.hardwareConcurrency === 'number' && nav.hardwareConcurrency <= 4) return true;
  if (typeof nav.deviceMemory === 'number' && nav.deviceMemory <= 4) return true;

  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl') || canvas.getContext('experimental-webgl');
    return !gl;
  } catch {
    return true;
  }
}

const CameraRig: React.FC<{
  phase: ConnectionPhase;
  mySeed?: number;
  partnerSeed?: number;
  onLowFps: () => void;
}> = ({ phase, mySeed, partnerSeed, onLowFps }) => {
  const { camera } = useThree();
  const pointerOffset = useRef({ x: 0, y: 0 });
  const fpsProbeRef = useRef({ frames: 0, elapsed: 0, checked: false });

  useEffect(() => {
    const onMove = (e: MouseEvent) => {
      pointerOffset.current.x = (e.clientX / window.innerWidth - 0.5) * 3.0;
      pointerOffset.current.y = (e.clientY / window.innerHeight - 0.5) * 1.6;
    };
    window.addEventListener('mousemove', onMove);
    return () => window.removeEventListener('mousemove', onMove);
  }, []);

  const targetVec = useMemo(() => new THREE.Vector3(), []);
  const lookVec = useMemo(() => new THREE.Vector3(0, 1.5, 0), []);

  useFrame(({ clock }, delta) => {
    // 2-second FPS probe to auto-fallback on struggling GPUs
    if (!fpsProbeRef.current.checked) {
      fpsProbeRef.current.frames += 1;
      fpsProbeRef.current.elapsed += delta;
      if (fpsProbeRef.current.elapsed >= 2.0) {
        fpsProbeRef.current.checked = true;
        const avgFps = fpsProbeRef.current.frames / fpsProbeRef.current.elapsed;
        if (avgFps < 20) {
          onLowFps();
        }
      }
    }

    const t = clock.getElapsedTime();

    if (phase === 'queue') {
      targetVec.set(Math.sin(t * 0.15) * 4, 21, 23);
      lookVec.set(0, 1.5, 0);
    } else if (phase === 'diving' && mySeed && partnerSeed) {
      const s = getPinPosition(mySeed);
      const e = getPinPosition(partnerSeed);
      const midX = (s[0] + e[0]) * 0.5;
      const midZ = (s[2] + e[2]) * 0.5;
      targetVec.set(midX, 7.5, midZ + 6);
      lookVec.set(midX, 3.0, midZ);
    } else {
      // Idle parallax + gentle auto-drift
      targetVec.set(
        Math.sin(t * 0.12) * 2.5 + pointerOffset.current.x,
        14.5 - pointerOffset.current.y,
        19.5
      );
      lookVec.set(0, 1.5, 0);
    }

    camera.position.lerp(targetVec, 0.05);
    camera.lookAt(lookVec);
  });

  return null;
};

export const IdukkiMap: React.FC<IdukkiMapProps> = (props) => {
  const [useFallback, setUseFallback] = useState(() => props.reduceEffects || isLowEndOrNoWebGL());
  const [tabHidden, setTabHidden] = useState(false);

  useEffect(() => {
    if (props.reduceEffects) {
      setUseFallback(true);
    }
  }, [props.reduceEffects]);

  useEffect(() => {
    const onVisibility = () => setTabHidden(document.hidden);
    document.addEventListener('visibilitychange', onVisibility);
    return () => document.removeEventListener('visibilitychange', onVisibility);
  }, []);

  const palette = useMemo(() => getIstTimePalette(), []);

  if (useFallback) {
    return <IdukkiMap2DFallback {...props} />;
  }

  return (
    <div className="w-full h-full" aria-hidden="true">
      <Canvas
        shadows
        dpr={[1, 1.5]}
        frameloop={tabHidden ? 'never' : 'always'}
        camera={{ position: [0, 14.5, 19.5], fov: 45, near: 0.5, far: 120 }}
      >
        <color attach="background" args={[palette.sky]} />
        <fog attach="fog" args={[palette.fog, 22, 58]} />

        <hemisphereLight args={[palette.hemiSky, palette.hemiGround, 0.9]} />
        <directionalLight
          position={[18, 26, 14]}
          color={palette.dirColor}
          intensity={palette.dirIntensity}
          castShadow
          shadow-mapSize-width={1024}
          shadow-mapSize-height={1024}
        />

        <IdukkiTerrain palette={palette} />
        <UserPins
          pins={props.pins}
          mySeed={props.mySeed}
          myEmoji={props.myEmoji}
          partnerSeed={props.partnerSeed}
          partnerEmoji={props.partnerEmoji}
          phase={props.phase}
          isNight={palette.isNight}
        />
        <ConnectionArc
          mySeed={props.mySeed}
          partnerSeed={props.partnerSeed}
          phase={props.phase}
        />
        <CameraRig
          phase={props.phase}
          mySeed={props.mySeed}
          partnerSeed={props.partnerSeed}
          onLowFps={() => setUseFallback(true)}
        />
      </Canvas>
    </div>
  );
};

export default IdukkiMap;
