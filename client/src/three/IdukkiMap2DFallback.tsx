import React from 'react';
import { motion } from 'framer-motion';
import { ConnectionPhase } from '../hooks/useConnectionSequence.js';
import { getIstTimePalette } from './terrainMath.js';

interface IdukkiMap2DFallbackProps {
  pins: Array<{ seed: number }>;
  mySeed?: number;
  myEmoji?: string;
  partnerSeed?: number;
  partnerEmoji?: string;
  phase: ConnectionPhase;
}

export const IdukkiMap2DFallback: React.FC<IdukkiMap2DFallbackProps> = ({
  pins,
  mySeed,
  myEmoji,
  partnerSeed,
  partnerEmoji,
  phase,
}) => {
  const palette = getIstTimePalette();
  const isLinking = phase === 'linking' || phase === 'diving';
  const showMatch = phase === 'matched' || isLinking;

  return (
    <div
      aria-hidden="true"
      className="relative w-full h-full overflow-hidden select-none"
      style={{
        background: palette.isNight
          ? 'linear-gradient(180deg, #0f172a 0%, #1e1b4b 60%, #020617 100%)'
          : 'linear-gradient(180deg, #dbeafe 0%, #bfdbfe 55%, #14532d 100%)',
      }}
    >
      {/* Stylized Idukki Hills & Arch Dam SVG */}
      <svg
        viewBox="0 0 1200 700"
        preserveAspectRatio="xMidYMid slice"
        className="w-full h-full opacity-90"
      >
        {/* Back ridge */}
        <path
          d="M0 420 L180 260 L380 340 L600 200 L840 320 L1020 220 L1200 360 L1200 700 L0 700 Z"
          fill={palette.isNight ? '#1e293b' : '#166534'}
        />
        {/* Mid hills */}
        <path
          d="M0 480 L240 350 L490 450 L720 340 L980 440 L1200 380 L1200 700 L0 700 Z"
          fill={palette.isNight ? '#0f172a' : '#15803d'}
        />
        {/* Reservoir water */}
        <path
          d="M420 460 Q600 420 780 470 L840 700 L360 700 Z"
          fill={palette.isNight ? '#0369a1' : '#0ea5e9'}
          opacity="0.75"
        />
        {/* Stylized Idukki Arch Dam */}
        <path
          d="M490 475 Q600 435 710 475 L700 520 Q600 480 500 520 Z"
          fill="#cbd5e1"
        />
        <circle cx="600" cy="456" r="5" fill="#f43f5e" />

        {/* Ambient online pins */}
        {pins.slice(0, 24).map((p, idx) => {
          const cx = 140 + ((p.seed * 37 + idx * 53) % 920);
          const cy = 320 + ((p.seed * 19 + idx * 29) % 240);
          return (
            <circle
              key={p.seed}
              cx={cx}
              cy={cy}
              r="4"
              fill="#818cf8"
              opacity={palette.isNight ? 0.9 : 0.65}
            />
          );
        })}

        {/* My Pin */}
        {mySeed && (
          <g>
            {phase === 'queue' && (
              <circle
                cx="380"
                cy="430"
                r="24"
                fill="none"
                stroke="#6366f1"
                strokeWidth="2"
                opacity="0.5"
              />
            )}
            <circle cx="380" cy="430" r="8" fill="#4f46e5" />
          </g>
        )}

        {/* Partner Pin */}
        {showMatch && partnerSeed && <circle cx="820" cy="390" r="8" fill="#10b981" />}

        {/* Animated Connection Arc */}
        {isLinking && (
          <motion.path
            d="M380 430 Q600 180 820 390"
            fill="none"
            stroke="#6366f1"
            strokeWidth="4"
            strokeLinecap="round"
            initial={{ pathLength: 0 }}
            animate={{ pathLength: 1 }}
            transition={{ duration: 1.0, ease: 'easeInOut' }}
          />
        )}
      </svg>

      {/* Floating emoji badges */}
      {mySeed && myEmoji && (
        <div
          className="absolute left-[30%] top-[54%] px-2 py-0.5 rounded-full bg-white/90 dark:bg-slate-900/90 border border-indigo-500/40 text-sm shadow-sm"
        >
          {myEmoji}
        </div>
      )}
      {showMatch && partnerEmoji && (
        <div
          className="absolute left-[66%] top-[48%] px-2 py-0.5 rounded-full bg-white/90 dark:bg-slate-900/90 border border-emerald-500/40 text-sm shadow-sm"
        >
          {partnerEmoji}
        </div>
      )}
    </div>
  );
};
