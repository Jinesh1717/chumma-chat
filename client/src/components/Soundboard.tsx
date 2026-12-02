import React, { useState, useEffect } from 'react';
import { Volume2, Clock } from 'lucide-react';
import { sounds } from '../audio/soundEngine.js';
import { Badge } from './ui/index.js';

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
      setCooldownRemaining((prev) => Math.max(0, prev - 0.2));
    }, 200);
    return () => clearInterval(timer);
  }, [cooldownRemaining]);

  const handlePlay = (soundId: string) => {
    if (cooldownRemaining > 0) return;
    sounds.playSoundboard(soundId);
    onTriggerSound(soundId);
    setCooldownRemaining(4.0);
  };

  return (
    <div className="flex flex-col h-full bg-white dark:bg-slate-900 rounded-card border border-slate-200 dark:border-slate-800 p-4 select-none">
      <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-slate-800 mb-3">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-control bg-indigo-600 text-white flex items-center justify-center">
            <Volume2 className="w-4 h-4" aria-hidden="true" />
          </div>
          <div>
            <h3 className="font-semibold text-sm text-slate-900 dark:text-white">Soundboard</h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">Plays for both peers</p>
          </div>
        </div>

        {cooldownRemaining > 0 ? (
          <Badge variant="warning">
            <Clock className="w-3 h-3" aria-hidden="true" />
            <span>{cooldownRemaining.toFixed(1)}s</span>
          </Badge>
        ) : (
          <Badge variant="success">Ready</Badge>
        )}
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 flex-1 content-center">
        {SOUNDS.map((snd) => {
          const isActive = activeSoundId === snd.id;
          return (
            <button
              key={snd.id}
              type="button"
              onClick={() => handlePlay(snd.id)}
              disabled={cooldownRemaining > 0}
              className={`p-3 rounded-control border flex flex-col items-center justify-center gap-1 text-center transition-colors duration-150 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                isActive
                  ? 'bg-indigo-600 text-white border-indigo-600'
                  : 'bg-slate-50 dark:bg-slate-800/60 hover:bg-slate-100 dark:hover:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100'
              }`}
            >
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
            </button>
          );
        })}
      </div>

      <p className="mt-3 pt-2 border-t border-slate-200 dark:border-slate-800 text-[11px] text-center text-slate-500 dark:text-slate-400">
        4-second cooldown between triggers
      </p>
    </div>
  );
};
