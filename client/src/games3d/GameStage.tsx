import React, { useEffect, useState } from 'react';
import { Canvas, useThree } from '@react-three/fiber';
import { Confetti3D } from './Confetti3D.js';
import { ScorePopupItem } from './gameJuice.js';

export function isWebGLAvailable(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    const canvas = document.createElement('canvas');
    return Boolean(
      window.WebGLRenderingContext &&
        (canvas.getContext('webgl') || canvas.getContext('experimental-webgl'))
    );
  } catch {
    return false;
  }
}

const StageLifecycle: React.FC<{ onHiddenChange?: (hidden: boolean) => void }> = ({
  onHiddenChange,
}) => {
  const { gl, invalidate } = useThree();

  useEffect(() => {
    gl.setClearColor(0x000000, 0);
  }, [gl]);

  useEffect(() => {
    const onVisibility = () => {
      const hidden = document.hidden;
      onHiddenChange?.(hidden);
      if (!hidden) invalidate();
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => document.removeEventListener('visibilitychange', onVisibility);
  }, [invalidate, onHiddenChange]);

  return null;
};

interface GameStageProps {
  children: React.ReactNode;
  fallback?: React.ReactNode;
  heightClassName?: string;
  cameraPosition?: [number, number, number];
  cameraFov?: number;
  confettiActive?: boolean;
  countdown?: number | 'GO' | null;
  scorePopups?: ScorePopupItem[];
  reduceEffects?: boolean;
  frameloop?: 'always' | 'demand';
  ariaLabel?: string;
}

export const GameStage: React.FC<GameStageProps> = ({
  children,
  fallback,
  heightClassName = 'h-56',
  cameraPosition = [0, 0.8, 6.2],
  cameraFov = 42,
  confettiActive = false,
  countdown = null,
  scorePopups = [],
  reduceEffects = false,
  frameloop = 'always',
  ariaLabel = '3D Game Stage',
}) => {
  const [webglOk, setWebglOk] = useState(true);
  const [isHidden, setIsHidden] = useState(false);

  useEffect(() => {
    setWebglOk(isWebGLAvailable());
  }, []);

  if (!webglOk || reduceEffects) {
    return (
      <div className={`relative w-full ${heightClassName} rounded-2xl overflow-hidden glass flex items-center justify-center`}>
        {fallback ?? (
          <div className="text-xs text-slate-500 dark:text-slate-400 font-medium px-4 text-center">
            2D Mode active (effects reduced or WebGL unavailable)
          </div>
        )}
      </div>
    );
  }

  return (
    <div
      className={`relative w-full ${heightClassName} rounded-2xl overflow-hidden glass border border-white/20 dark:border-white/10`}
      role="region"
      aria-label={ariaLabel}
    >
      <Canvas
        dpr={[1, 1.5]}
        frameloop={isHidden ? 'demand' : frameloop}
        camera={{ position: cameraPosition, fov: cameraFov, near: 0.1, far: 50 }}
        gl={{ alpha: true, antialias: true, powerPreference: 'high-performance' }}
        onCreated={({ gl }) => {
          gl.setClearColor(0x000000, 0);
        }}
      >
        <StageLifecycle onHiddenChange={setIsHidden} />
        <ambientLight intensity={0.85} />
        <directionalLight position={[4, 7, 6]} intensity={1.35} color="#ffffff" />
        <directionalLight position={[-5, -2, 4]} intensity={0.55} color="#818cf8" />
        <pointLight position={[0, 3, 3]} intensity={0.7} color="#f59e0b" />
        {children}
        <Confetti3D active={confettiActive} />
      </Canvas>

      {/* 3-2-1-GO Countdown Overlay */}
      {countdown !== null && (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center z-20">
          <div
            key={String(countdown)}
            className="px-5 py-2 rounded-2xl glass-strong text-3xl font-extrabold tracking-tight text-indigo-600 dark:text-indigo-300 shadow-lg animate-bounce"
          >
            {countdown}
          </div>
        </div>
      )}

      {/* Floating Score Popups */}
      {scorePopups.length > 0 && (
        <div className="pointer-events-none absolute top-2 right-2 flex flex-col gap-1 z-20">
          {scorePopups.map((popup) => (
            <span
              key={popup.id}
              className="px-2.5 py-0.5 rounded-full text-xs font-bold glass-pill text-emerald-600 dark:text-emerald-300 shadow-sm"
            >
              {popup.text}
            </span>
          ))}
        </div>
      )}
    </div>
  );
};
