import React, { useState, useEffect } from 'react';
import { Volume2, Sparkles, Clock } from 'lucide-react';
import { sounds } from '../audio/soundEngine.js';

interface SoundboardProps {
  onTriggerSound: (soundId: string) => void;
  activeSoundId: string | null;
}

const SOUNDS = [
  { id: 'vine-boom', label: 'Vine Boom', emoji: '💥', desc: 'Heavy bass drop' },
  { id: 'bruh', label: 'Bruh', emoji: '🗿', desc: 'Deep vocal drop' },
  { id: 'cricket', label: 'Cricket', emoji: '🦗', desc: 'Awkward silence' },
  { id: 'suspense', label: 'Suspense', emoji: '🎻', desc: 'Dramatic string' },
  { id: 'badumtss', label: 'Ba-Dum-Tss', emoji: '🥁', desc: 'Punchline rimshot' },
  { id: 'airhorn', label: 'Airhorn', emoji: '📯', desc: 'Hype celebration' },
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
    setCooldownRemaining(4.0); // 4-second debounce
  };

  return (
    <div className="flex flex-col h-full bg-[#16060d]/80 rounded-2xl border border-rose-500/20 p-4 shadow-xl text-rose-50 select-none">
      <div className="flex items-center justify-between pb-3 border-b border-rose-500/20 mb-3">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-lg bg-gradient-to-tr from-[#ff4370] to-[#ff85a1] flex items-center justify-center text-white shadow-md shadow-rose-500/30">
            <Volume2 className="w-4 h-4" />
          </div>
          <div>
            <h3 className="font-extrabold text-sm text-white tracking-tight">Shared Soundboard</h3>
            <p className="text-[10px] text-rose-300">Plays synchronously for both of you</p>
          </div>
        </div>

        {cooldownRemaining > 0 ? (
          <div className="flex items-center gap-1 text-[11px] font-mono text-amber-300 bg-amber-500/10 px-2 py-0.5 rounded-full border border-amber-500/30">
            <Clock className="w-3 h-3 animate-spin" />
            <span>{cooldownRemaining.toFixed(1)}s</span>
          </div>
        ) : (
          <span className="text-[10px] text-emerald-400 font-bold bg-emerald-500/10 px-2 py-0.5 rounded-full border border-emerald-500/30">
            Ready
          </span>
        )}
      </div>

      {/* 6 Grid Sound Buttons */}
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 flex-1 content-center">
        {SOUNDS.map((snd) => {
          const isActive = activeSoundId === snd.id;
          return (
            <button
              key={snd.id}
              onClick={() => handlePlay(snd.id)}
              disabled={cooldownRemaining > 0}
              className={`p-3 rounded-2xl flex flex-col items-center justify-center gap-1 text-center transition-all cursor-pointer relative overflow-hidden group ${
                isActive
                  ? 'bg-gradient-to-tr from-[#ff4370] to-[#ff85a1] text-white scale-105 shadow-lg shadow-rose-500/50'
                  : 'bg-white/5 hover:bg-white/10 border border-rose-500/20 text-rose-100 hover:border-rose-400/40 hover:scale-[1.03]'
              } disabled:opacity-40 disabled:hover:scale-100`}
            >
              <span className="text-2xl group-hover:scale-125 transition-transform duration-200">
                {snd.emoji}
              </span>
              <span className="font-black text-xs text-white tracking-tight">{snd.label}</span>
              <span className="text-[9px] text-rose-300/80">{snd.desc}</span>

              {/* Active Sound Ripple Glow */}
              {isActive && (
                <div className="absolute inset-0 border-2 border-white rounded-2xl animate-ping pointer-events-none" />
              )}
            </button>
          );
        })}
      </div>

      <div className="mt-3 pt-2 border-t border-rose-500/20 text-[10px] text-center text-rose-300/60 font-medium">
        ⚡ 4-second anti-spam delay between sound triggers
      </div>
    </div>
  );
};
