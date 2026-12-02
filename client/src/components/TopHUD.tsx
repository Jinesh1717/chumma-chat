import React from 'react';
import { Heart, Volume2, VolumeX, RotateCcw, ShieldCheck, MapPin, Sparkles, MessageCircleHeart } from 'lucide-react';
import { UserSession, QueueStatus, ZoneInfo } from '../types.js';

interface TopHUDProps {
  session: UserSession;
  stats: QueueStatus;
  activeZone: ZoneInfo | null;
  isMuted: boolean;
  onToggleMute: () => void;
  onResetCar: () => void;
  onInstantQueue: () => void;
  onTeleportToZone: (zoneId: string) => void;
  inQueueOrChat: boolean;
}

export const TopHUD: React.FC<TopHUDProps> = ({
  session,
  stats,
  activeZone,
  isMuted,
  onToggleMute,
  onResetCar,
  onInstantQueue,
  onTeleportToZone,
  inQueueOrChat
}) => {
  return (
    <header className="fixed top-0 left-0 right-0 z-20 pointer-events-none p-4 flex flex-col md:flex-row items-start md:items-center justify-between gap-3">
      {/* Left: Romantic Identity & Campus Badge */}
      <div className="pointer-events-auto flex items-center gap-3 glass-panel-subtle-love px-4 py-2.5 rounded-2xl shadow-xl border border-rose-300/30">
        <div
          className="w-5 h-5 rounded-full ring-2 ring-white/50 shrink-0 flex items-center justify-center shadow-md shadow-rose-600/40"
          style={{ backgroundColor: session.avatarColor }}
        >
          <Heart className="w-3 h-3 fill-white text-white" />
        </div>
        <div>
          <div className="flex items-center gap-2">
            <span className="font-extrabold text-sm text-white tracking-tight">{session.pseudonym}</span>
            <span className="flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] bg-rose-500/25 text-rose-200 font-mono font-bold border border-rose-400/40">
              <ShieldCheck className="w-3 h-3 text-rose-300" />
              @{session.allowedDomain}
            </span>
          </div>
          <div className="flex items-center gap-1.5 text-[11px] text-rose-200/90 font-medium">
            <MapPin className="w-3 h-3 text-rose-400" />
            <span>{activeZone ? activeZone.name : 'Strolling Romantic Campus'}</span>
          </div>
        </div>
      </div>

      {/* Center: Live Love Presence Stats */}
      <div className="pointer-events-auto flex items-center gap-4 glass-panel-subtle-love px-4 py-2 rounded-2xl border border-rose-300/30 text-xs">
        <div className="flex items-center gap-1.5 text-rose-100">
          <Heart className="w-3.5 h-3.5 fill-rose-500 text-rose-500 animate-pulse" />
          <span className="font-bold text-white">{stats.onlineCount}</span>
          <span className="text-rose-200 hidden sm:inline">Students</span>
        </div>

        <div className="h-4 w-px bg-rose-700/50" />

        <div className="flex items-center gap-1.5 text-rose-100">
          <Sparkles className="w-3.5 h-3.5 text-amber-300" />
          <span className="font-bold text-white">{stats.queueCount}</span>
          <span className="text-rose-200 hidden sm:inline">Seeking Match</span>
        </div>

        <div className="h-4 w-px bg-rose-700/50" />

        <div className="flex items-center gap-1.5 text-rose-100">
          <MessageCircleHeart className="w-3.5 h-3.5 text-rose-400" />
          <span className="font-bold text-rose-300">{stats.activeChatsCount}</span>
          <span className="text-rose-200 hidden sm:inline">Live Chats</span>
        </div>
      </div>

      {/* Right: Controls & Instant Match Button */}
      <div className="pointer-events-auto flex items-center gap-2">
        {/* Drive controls pill */}
        <div className="hidden lg:flex items-center gap-2 px-3 py-1.5 rounded-xl glass-panel-subtle-love text-[11px] text-rose-100 font-mono border border-rose-300/30">
          <span className="bg-rose-900/60 px-1.5 py-0.5 rounded text-white font-bold">WASD</span> Drive
          <span className="bg-rose-900/60 px-1.5 py-0.5 rounded text-white font-bold">SPACE</span> Drift
          <span className="bg-rose-900/60 px-1.5 py-0.5 rounded text-white font-bold">E</span> Connect
        </div>

        {/* Reset Car */}
        <button
          onClick={onResetCar}
          title="Reset Car (R)"
          className="p-2.5 rounded-xl glass-panel-subtle-love hover:bg-rose-900/40 text-rose-200 hover:text-white transition-all border border-rose-300/30 cursor-pointer"
        >
          <RotateCcw className="w-4 h-4" />
        </button>

        {/* Sound Toggle */}
        <button
          onClick={onToggleMute}
          title={isMuted ? 'Unmute Audio' : 'Mute Audio'}
          className="p-2.5 rounded-xl glass-panel-subtle-love hover:bg-rose-900/40 text-rose-200 hover:text-white transition-all border border-rose-300/30 cursor-pointer"
        >
          {isMuted ? <VolumeX className="w-4 h-4 text-rose-400" /> : <Volume2 className="w-4 h-4 text-rose-300" />}
        </button>

        {/* Cupid's Call CTA */}
        {!inQueueOrChat && (
          <button
            onClick={onInstantQueue}
            className="flex items-center gap-2 px-4 py-2 rounded-xl bg-gradient-to-r from-rose-500 to-red-600 hover:from-rose-400 hover:to-red-500 text-white font-black text-xs shadow-lg shadow-rose-600/30 transition-all cursor-pointer hover:scale-105"
          >
            <Heart className="w-3.5 h-3.5 fill-white animate-pulse" />
            <span>Cupid's Call</span>
          </button>
        )}
      </div>
    </header>
  );
};
