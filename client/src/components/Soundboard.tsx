import React, { useState, useEffect } from 'react';
import { Volume2, Clock } from 'lucide-react';
import { motion } from 'framer-motion';
import { sounds } from '../audio/soundEngine.js';
import { Badge, TiltCard } from './ui/index.js';

interface SoundboardProps {
  onTriggerSound: (soundId: string) => void;
  activeSoundId: string | null;
}

const SOUNDS = [
  { id: 'vine-boom', label: 'Vine Boom', emoji: '💥', desc: 'Heavy bass drop' },
  { id: 'bruh', label: 'Bruh', emoji: '🗿', desc: 'Vocal drop' },
  { id: 'cricket', label: 'Cricket', emoji: '🦗', desc: 'Awkward silence' },
  { id: 'suspense', label: 'Suspense', emoji: '🎻', desc: 'Tension chord' },
  { id: 'badumtss', label: 'Ba-Dum-Tss', emoji: '🥁', desc: 'Rimshot' },
  { id: 'airhorn', label: 'Airhorn', emoji: '📯', desc: 'Triple blast' },
];

export const Soundboard: React.FC<SoundboardProps> = ({ onTriggerSound, activeSoundId }) => {
  const [cooldownRemaining, setCooldownRemaining] = useState(0);

  useEffect(() => {
    if (cooldownRemaining <= 0) return;
    const timer = setInterval(() => {
      setCooldownRemaining((prev) => Math.max(0, prev - 0.1));
    }, 100);
    return () => clearInterval(timer);
  }, [cooldownRemaining]);

  const handlePlay = (soundId: string) => {
    if (cooldownRemaining > 0) return;
    sounds.playSoundboard(soundId);
    sounds.triggerHaptic(20);
    onTriggerSound(soundId);
    setCooldownRemaining(4.0);
  };

  const cooldownRatio = Math.max(0, Math.min(1, cooldownRemaining / 4.0));
  const circumference = 2 * Math.PI * 10;

  return (
    <div className="flex flex-col h-full glass rounded-card p-4 select-none">
      <div className="flex items-center justify-between pb-3 border-b border-white/20 dark:border-white/10 mb-3">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-control bg-indigo-600 text-white flex items-center justify-center shadow-sm">
            <Volume2 className="w-4 h-4" aria-hidden="true" />
          </div>
          <div>
            <h3 className="font-semibold text-sm text-slate-900 dark:text-white">Soundboard</h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">Plays for both peers</p>
          </div>
        </div>

        {cooldownRemaining > 0 ? (
          <div className="flex items-center gap-1.5">
            <svg className="w-6 h-6 -rotate-90" viewBox="0 0 24 24" aria-hidden="true">
              <circle cx="12" cy="12" r="10" fill="none" stroke="currentColor" strokeOpacity="0.15" strokeWidth="2.5" />
              <circle
                cx="12"
                cy="12"
                r="10"
                fill="none"
                stroke="#f59e0b"
                strokeWidth="2.5"
                strokeDasharray={circumference}
                strokeDashoffset={circumference * (1 - cooldownRatio)}
                strokeLinecap="round"
              />
            </svg>
            <Badge variant="warning">
              <Clock className="w-3 h-3" aria-hidden="true" />
              <span>{cooldownRemaining.toFixed(1)}s</span>
            </Badge>
          </div>
        ) : (
          <Badge variant="success">Ready</Badge>
        )}
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 flex-1 content-center">
        {SOUNDS.map((snd) => {
          const isActive = activeSoundId === snd.id;
          return (
            <TiltCard key={snd.id}>
              <motion.button
                type="button"
                whileTap={{ scale: 0.93, y: 2 }}
                transition={{ type: 'spring', stiffness: 450, damping: 24 }}
                onClick={() => handlePlay(snd.id)}
                disabled={cooldownRemaining > 0}
                className={`relative w-full p-3 rounded-xl border flex flex-col items-center justify-center gap-1 text-center transition-all duration-150 cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed ${
                  isActive
                    ? 'bg-indigo-600 text-white border-indigo-500 shadow-lg shadow-indigo-500/25'
                    : 'glass-pill text-slate-900 dark:text-slate-100 hover:bg-white/60 dark:hover:bg-slate-800/70'
                }`}
              >
                {isActive && (
                  <span
                    className="absolute inset-0 rounded-xl border-2 border-indigo-300 animate-ping opacity-40 pointer-events-none"
                    aria-hidden="true"
                  />
                )}
                <span className="text-xl" aria-hidden="true">
                  {snd.emoji}
                </span>
                <span className="font-semibold text-xs">{snd.label}</span>
                <span
                  className={`text-[11px] ${
                    isActive ? 'text-indigo-100' : 'text-slate-500 dark:text-slate-400'
                  }`}
                >
                  {snd.desc}
                </span>
              </motion.button>
            </TiltCard>
          );
        })}
      </div>
    </div>
  );
};
