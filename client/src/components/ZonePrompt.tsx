import React from 'react';
import { Heart, ArrowRight } from 'lucide-react';
import { ZoneInfo } from '../types.js';

interface ZonePromptProps {
  zone: ZoneInfo;
  onEnterQueue: () => void;
}

export const ZonePrompt: React.FC<ZonePromptProps> = ({ zone, onEnterQueue }) => {
  return (
    <div className="fixed bottom-8 left-1/2 -translate-x-1/2 z-30 pointer-events-auto animate-bounce-slow">
      <div className="glass-panel-love px-6 py-4 rounded-3xl flex items-center gap-4 shadow-2xl border border-rose-300/40">
        <div
          className="w-12 h-12 rounded-2xl flex items-center justify-center text-white font-black shadow-lg shadow-rose-600/40 shrink-0 bg-gradient-to-tr from-rose-600 to-red-500 border border-white/40 animate-heartbeat"
        >
          <Heart className="w-6 h-6 fill-white" />
        </div>

        <div>
          <div className="flex items-center gap-2">
            <span className="font-black text-white text-sm tracking-tight">{zone.name}</span>
            <span className="text-[10px] uppercase font-bold px-2 py-0.5 rounded-full bg-rose-500/25 text-rose-200 border border-rose-400/40">
              Love Gazebo
            </span>
          </div>
          <p className="text-xs text-rose-200 mt-0.5 font-medium">
            Drive in or press <kbd className="px-1.5 py-0.5 rounded bg-rose-950/80 text-white font-mono font-bold border border-rose-400/40">E</kbd> / <kbd className="px-1.5 py-0.5 rounded bg-rose-950/80 text-white font-mono font-bold border border-rose-400/40">Space</kbd> to match anonymously with a campus sweetheart!
          </p>
        </div>

        <button
          onClick={onEnterQueue}
          className="ml-2 px-5 py-2.5 rounded-2xl font-black text-xs bg-gradient-to-r from-rose-500 via-red-500 to-rose-600 hover:from-rose-400 hover:to-red-400 text-white flex items-center gap-1.5 shadow-lg shadow-rose-600/35 transition-all hover:scale-105 cursor-pointer"
        >
          <span>Connect</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
};
