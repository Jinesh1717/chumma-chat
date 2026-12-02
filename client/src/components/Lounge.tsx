import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Send,
  Radio,
  Gamepad2,
  Volume2,
  VolumeX,
  FastForward,
  AlertOctagon,
  Sparkles,
  ShieldCheck,
  ShieldAlert,
  Smile,
  X,
  IceCream,
  Users,
  Clock,
  Dices,
  Flame,
  Pencil
} from 'lucide-react';
import {
  UserSession,
  ChatMessage,
  ModerationWarning,
  QueueStatus,
  MatchData,
  Connect4State,
  DoodleState,
  GameChallenge,
  GameType
} from '../types.js';
import { CAMPUS_ICEBREAKERS } from '../data/campusData.js';
import { Connect4Game } from './Connect4Game.js';
import { DoodleGame } from './DoodleGame.js';
import { Soundboard } from './Soundboard.js';
import { sounds } from '../audio/soundEngine.js';

interface LoungeProps {
  socketId: string;
  session: UserSession;
  stats: QueueStatus;
  inQueue: boolean;
  matchData: MatchData | null;
  messages: ChatMessage[];
  partnerTyping: boolean;
  moderationWarning: ModerationWarning | null;
  cooldownSeconds: number;
  isMuted: boolean;
  activeGame: GameType;
  connect4State: Connect4State | null;
  doodleState: DoodleState | null;
  incomingStroke: any;
  incomingClear: boolean;
  gameChallenge: GameChallenge | null;
  activeSoundId: string | null;
  onToggleMute: () => void;
  onJoinQueue: () => void;
  onLeaveQueue: () => void;
  onSendMessage: (text: string) => void;
  onSendTyping: (isTyping: boolean) => void;
  onSkipPartner: () => void;
  onReportAndBlock: (reason: string) => void;
  onUncomfortableLeave: () => void;
  onSendIcebreaker: (question: string) => void;
  onChallengeGame: (gameType: 'doodle' | 'connect4') => void;
  onAcceptGame: (gameType: 'doodle' | 'connect4') => void;
  onDeclineGame: () => void;
  onMakeConnect4Move: (col: number) => void;
  onSendDoodleStroke: (strokeData: any) => void;
  onClearDoodleCanvas: () => void;
  onGuessDoodle: (guessText: string) => void;
  onTriggerSoundboard: (soundId: string) => void;
  onEndGame: () => void;
}

const EMOJI_LIST = ['🏎️', '🎓', '⚡', '📚', '☕', '🚀', '🔥', '👀', '🎉', '💡', '❤️', '🍜'];

export const Lounge: React.FC<LoungeProps> = ({
  socketId,
  session,
  stats,
  inQueue,
  matchData,
  messages,
  partnerTyping,
  moderationWarning,
  cooldownSeconds,
  isMuted,
  activeGame,
  connect4State,
  doodleState,
  incomingStroke,
  incomingClear,
  gameChallenge,
  activeSoundId,
  onToggleMute,
  onJoinQueue,
  onLeaveQueue,
  onSendMessage,
  onSendTyping,
  onSkipPartner,
  onReportAndBlock,
  onUncomfortableLeave,
  onSendIcebreaker,
  onChallengeGame,
  onAcceptGame,
  onDeclineGame,
  onMakeConnect4Move,
  onSendDoodleStroke,
  onClearDoodleCanvas,
  onGuessDoodle,
  onTriggerSoundboard,
  onEndGame,
}) => {
  const [inputText, setInputText] = useState('');
  const [activeSideTab, setActiveSideTab] = useState<'games' | 'soundboard'>('games');
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const [showReportModal, setShowReportModal] = useState(false);
  const [rulesAccepted, setRulesAccepted] = useState(() => {
    return typeof window !== 'undefined' && localStorage.getItem('campus_rules_accepted') === 'true';
  });
  const [showRulesModal, setShowRulesModal] = useState(false);
  const [reportReason, setReportReason] = useState('Inappropriate behavior or community guidelines violation');

  const handleFindChatClick = () => {
    if (!rulesAccepted) {
      setShowRulesModal(true);
      return;
    }
    onJoinQueue();
  };

  const handleAcceptRules = () => {
    if (typeof window !== 'undefined') {
      localStorage.setItem('campus_rules_accepted', 'true');
    }
    setRulesAccepted(true);
    setShowRulesModal(false);
    onJoinQueue();
  };

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const typingTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  // Auto-scroll messages
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, partnerTyping]);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value.slice(0, 500);
    setInputText(val);

    onSendTyping(true);
    if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
    typingTimeoutRef.current = setTimeout(() => {
      onSendTyping(false);
    }, 1500);
  };

  const handleSend = () => {
    if (!inputText.trim() || cooldownSeconds > 0) return;
    onSendMessage(inputText.trim());
    setInputText('');
    onSendTyping(false);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') handleSend();
  };

  const handleRandomIcebreaker = () => {
    const q = CAMPUS_ICEBREAKERS[Math.floor(Math.random() * CAMPUS_ICEBREAKERS.length)];
    onSendIcebreaker(q);
  };

  return (
    <div className="relative w-screen h-screen overflow-hidden bg-[#0e0307] text-rose-50 flex flex-col select-none">
      {/* Dynamic 2D Fluid Gradient Mesh Background */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden z-0">
        <div className="absolute top-[-20%] left-[-10%] w-[650px] h-[650px] rounded-full bg-gradient-to-br from-[#ff4370]/20 to-[#ff85a1]/5 blur-[120px] animate-pulse-slow" />
        <div className="absolute bottom-[-15%] right-[-10%] w-[700px] h-[700px] rounded-full bg-gradient-to-tl from-[#9f1239]/25 to-transparent blur-[130px] animate-pulse-slow" />
        <div className="absolute top-[40%] left-[30%] w-[500px] h-[500px] rounded-full bg-gradient-to-r from-[#ff4370]/10 to-transparent blur-[140px]" />
        <div className="absolute inset-0 bg-[radial-gradient(rgba(255,67,112,0.08)_1px,transparent_1px)] [background-size:24px_24px] opacity-40" />
      </div>

      {/* TOP HEADER HUD */}
      <header className="relative z-20 px-4 py-3 bg-[#16060d]/75 backdrop-blur-md border-b border-rose-500/20 flex items-center justify-between gap-3 shrink-0">
        {/* Left: User Identity Badge */}
        <div className="flex items-center gap-2.5">
          <div
            className="w-9 h-9 rounded-xl flex items-center justify-center text-lg shadow-md border border-white/20 shrink-0"
            style={{ backgroundColor: session.avatarColor }}
          >
            {session.avatarEmoji || '🐱'}
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-extrabold text-sm text-white tracking-tight">
                {session.pseudonym}
              </span>
              <span className="flex items-center gap-1 px-2 py-0.5 rounded-full bg-rose-500/20 text-rose-200 text-[10px] font-mono font-bold border border-rose-400/30">
                <ShieldCheck className="w-3 h-3 text-rose-300" />
                @{session.allowedDomain}
              </span>
            </div>
            <div className="text-[11px] text-rose-300/80 font-medium flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              <span>Campus Lounge Online</span>
            </div>
          </div>
        </div>

        {/* Center: Live Presence Stats */}
        <div className="hidden md:flex items-center gap-4 px-4 py-1.5 rounded-2xl bg-white/5 border border-rose-500/20 text-xs">
          <div className="flex items-center gap-1.5 text-rose-200">
            <Users className="w-3.5 h-3.5 text-rose-400" />
            <span className="font-bold text-white">{stats.onlineCount}</span>
            <span className="text-rose-300/70">Online</span>
          </div>
          <div className="h-3 w-px bg-rose-500/30" />
          <div className="flex items-center gap-1.5 text-rose-200">
            <Radio className="w-3.5 h-3.5 text-amber-400 animate-pulse" />
            <span className="font-bold text-white">{stats.queueCount}</span>
            <span className="text-rose-300/70">In Queue</span>
          </div>
          <div className="h-3 w-px bg-rose-500/30" />
          <div className="flex items-center gap-1.5 text-rose-200">
            <Flame className="w-3.5 h-3.5 text-[#ff4370]" />
            <span className="font-bold text-white">{stats.activeChatsCount}</span>
            <span className="text-rose-300/70">Active Pairs</span>
          </div>
        </div>

        {/* Right: Actions */}
        <div className="flex items-center gap-2">
          {/* Icebreaker button */}
          {matchData && (
            <motion.button
              whileHover={{ scale: 1.04 }}
              whileTap={{ scale: 0.96 }}
              onClick={handleRandomIcebreaker}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-gradient-to-r from-amber-500/20 to-rose-500/20 hover:from-amber-500/30 hover:to-rose-500/30 border border-amber-500/30 text-amber-200 text-xs font-bold transition-all cursor-pointer"
            >
              <span>🧊</span>
              <span className="hidden sm:inline">Break the Ice</span>
            </motion.button>
          )}

          {/* Sound Toggle */}
          <button
            onClick={onToggleMute}
            title={isMuted ? 'Unmute Audio' : 'Mute Audio'}
            className="p-2 rounded-xl bg-white/5 hover:bg-white/10 border border-rose-500/20 text-rose-200 hover:text-white transition-colors cursor-pointer"
          >
            {isMuted ? <VolumeX className="w-4 h-4 text-red-400" /> : <Volume2 className="w-4 h-4 text-rose-300" />}
          </button>

          {/* Hop in queue if idle */}
          {!inQueue && !matchData && (
            <button
              onClick={handleFindChatClick}
              className="px-4 py-2 rounded-xl font-black text-xs bg-gradient-to-r from-[#ff4370] to-[#ff85a1] hover:opacity-90 text-white shadow-lg shadow-rose-500/30 transition-all cursor-pointer"
            >
              Find a chat
            </button>
          )}
        </div>
      </header>

      {/* MAIN BODY AREA */}
      <div className="relative z-10 flex-1 flex flex-col md:flex-row overflow-hidden p-3 sm:p-4 gap-3 sm:gap-4">
        {/* 1. RADAR QUEUE SCREEN (When looking for match) */}
        <AnimatePresence>
          {inQueue && !matchData && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 z-40 bg-[#0d0106]/80 backdrop-blur-md flex items-center justify-center p-4"
            >
              <div className="p-8 rounded-3xl bg-[#1a080f]/90 border border-rose-500/30 max-w-sm w-full text-center shadow-2xl relative">
                {/* High-Energy Pulsing Radar Circles */}
                <div className="relative w-40 h-40 mx-auto mb-6 flex items-center justify-center">
                  <div className="absolute inset-0 rounded-full border-2 border-[#ff4370]/40 animate-ping" />
                  <div className="absolute inset-3 rounded-full border border-[#ff85a1]/50 animate-pulse" />
                  <div className="absolute inset-8 rounded-full border border-rose-400/40" />
                  <div className="relative z-10 w-16 h-16 rounded-2xl bg-gradient-to-tr from-[#ff4370] to-[#ff85a1] flex items-center justify-center text-white shadow-xl shadow-rose-500/40">
                    <Radio className="w-8 h-8 animate-pulse" />
                  </div>
                </div>

                <h3 className="text-lg font-black text-white mb-1">Scanning Campus Lounge</h3>
                <p className="text-xs text-rose-300/80 mb-6 leading-relaxed font-medium">
                  Connecting to another verified student from your campus...
                </p>

                <button
                  onClick={onLeaveQueue}
                  className="w-full py-2.5 px-4 rounded-xl text-xs font-bold bg-white/10 hover:bg-white/20 border border-rose-500/30 text-rose-200 transition-colors cursor-pointer"
                >
                  Cancel Matchmaking
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* 2. IDLE WELCOME SCREEN (When not matched and not in queue) */}
        {!inQueue && !matchData && (
          <div className="flex-1 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              className="p-8 rounded-3xl bg-[#16060d]/80 backdrop-blur-xl border border-rose-500/25 max-w-md w-full text-center shadow-2xl"
            >
              <div className="w-16 h-16 mx-auto mb-4 rounded-2xl bg-gradient-to-tr from-[#ff4370] to-[#ff85a1] flex items-center justify-center text-3xl shadow-xl shadow-rose-500/30">
                {session.avatarEmoji || '🎮'}
              </div>

              <h2 className="text-xl font-black text-white mb-1">Welcome to Campus Lounge</h2>
              <p className="text-xs text-rose-300/80 mb-6 leading-relaxed">
                Connect with random peers from your college, play real-time Doodle & Connect-4 mini-games, and trigger funny shared soundboard memes!
              </p>

              <button
                onClick={handleFindChatClick}
                className="w-full py-3.5 px-6 rounded-2xl font-black text-sm bg-gradient-to-r from-[#ff4370] via-[#ff5c8a] to-[#ff85a1] hover:opacity-95 text-white shadow-xl shadow-rose-500/35 transition-all cursor-pointer flex items-center justify-center gap-2"
              >
                <Radio className="w-4 h-4 animate-pulse" />
                <span>Find a chat</span>
              </button>
            </motion.div>
          </div>
        )}

        {/* 3. ACTIVE CHAT & MINI-GAMES SPLIT LAYOUT */}
        {matchData && (
          <>
            {/* LEFT COLUMN: CHAT WINDOW (60% Desktop) */}
            <div className="flex-1 flex flex-col h-full rounded-2xl bg-[#16060d]/85 backdrop-blur-xl border border-rose-500/25 shadow-2xl overflow-hidden min-w-0">
              {/* Chat Header: Peer Profile & Safety Controls */}
              <div className="px-4 py-3 bg-[#1c0812]/80 border-b border-rose-500/20 flex items-center justify-between gap-3 shrink-0">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div
                    className="w-9 h-9 rounded-xl flex items-center justify-center text-lg shadow-md border border-white/20 shrink-0"
                    style={{ backgroundColor: matchData.partnerColor }}
                  >
                    {matchData.partnerEmoji || '🏎️'}
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-extrabold text-sm text-white truncate">
                        {matchData.partnerPseudonym}
                      </span>
                      <span className="px-1.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 text-[9px] font-bold border border-emerald-500/30">
                        Verified
                      </span>
                    </div>
                    <p className="text-[10px] text-rose-300/70 truncate">Anonymous Peer</p>
                  </div>
                </div>

                {/* Safety Action Toolbar */}
                <div className="flex items-center gap-1.5">
                  <button
                    onClick={onUncomfortableLeave}
                    title="End chat immediately without penalty"
                    className="px-2.5 py-1.5 rounded-xl bg-white/5 hover:bg-white/10 border border-rose-500/20 text-rose-200 hover:text-white text-xs font-semibold transition-all cursor-pointer"
                  >
                    I&apos;m uncomfortable
                  </button>

                  <button
                    onClick={onSkipPartner}
                    title="Skip to next peer (ESC)"
                    className="flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-white/5 hover:bg-white/10 border border-rose-500/20 text-rose-200 hover:text-white text-xs font-bold transition-all cursor-pointer"
                  >
                    <FastForward className="w-3.5 h-3.5 text-[#ff85a1]" />
                    <span className="hidden sm:inline">Next (ESC)</span>
                  </button>

                  <button
                    onClick={() => setShowReportModal(true)}
                    title="Report & permanently block peer"
                    className="p-1.5 rounded-xl bg-red-950/40 hover:bg-red-900/50 border border-red-500/30 text-red-300 hover:text-white transition-colors cursor-pointer"
                  >
                    <AlertOctagon className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Game Challenge Notification Pill */}
              {gameChallenge && (
                <div className="mx-4 mt-3 p-3 rounded-2xl bg-gradient-to-r from-[#ff4370]/20 to-[#ff85a1]/20 border border-rose-400/40 flex items-center justify-between gap-3 text-xs">
                  <div className="flex items-center gap-2">
                    <Gamepad2 className="w-4 h-4 text-[#ff85a1] animate-bounce" />
                    <span>
                      <strong className="text-white">{gameChallenge.challengerPseudonym}</strong> challenged you to{' '}
                      <strong className="text-[#ff85a1] uppercase">{gameChallenge.gameType}</strong>!
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      onClick={onDeclineGame}
                      className="px-2.5 py-1 rounded-lg bg-white/10 text-rose-200 font-bold hover:bg-white/20 transition-colors"
                    >
                      Decline
                    </button>
                    <button
                      onClick={() => onAcceptGame(gameChallenge.gameType)}
                      className="px-3 py-1 rounded-lg bg-[#ff4370] text-white font-bold hover:bg-[#ff5c8a] shadow-md shadow-rose-500/30 transition-colors"
                    >
                      Accept!
                    </button>
                  </div>
                </div>
              )}

              {/* Moderation Warning Toast */}
              {moderationWarning && (
                <div className="mx-4 mt-3 p-3 rounded-2xl bg-red-950/80 border border-red-500/40 text-red-100 text-xs animate-shake">
                  <div className="flex items-start gap-2">
                    <ShieldAlert className="w-4 h-4 text-red-300 shrink-0 mt-0.5" />
                    <div>
                      <p className="font-bold text-red-200">Campus Safety Filter</p>
                      <p className="text-rose-100 mt-0.5 leading-relaxed">{moderationWarning.message}</p>
                      {moderationWarning.infractionCount && moderationWarning.infractionCount > 0 && (
                        <p className="text-[11px] text-rose-300 font-semibold mt-1">
                          Infraction notice: {moderationWarning.infractionCount}/3 (3 strikes triggers a 30s pause).
                        </p>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* Messages Thread */}
              <div className="flex-1 overflow-y-auto p-4 space-y-3">
                <div className="p-3 rounded-2xl bg-white/5 border border-rose-500/15 text-center text-xs text-rose-300/80">
                  <p className="font-bold text-white mb-0.5">🔒 100% Anonymous & Secure</p>
                  <p>Messages are strictly text-only. Gender queries, personal phone numbers, and handles are prohibited.</p>
                </div>

                {messages.map((msg) => (
                  <div
                    key={msg.id}
                    className={`flex flex-col ${msg.isSelf ? 'items-end' : 'items-start'}`}
                  >
                    <div className="flex items-center gap-1.5 mb-1 px-1 text-[10px] text-rose-300/70">
                      <span className="font-bold text-white">
                        {msg.isSelf ? 'You' : msg.senderPseudonym}
                      </span>
                      <span>•</span>
                      <span>
                        {new Date(msg.timestamp).toLocaleTimeString([], {
                          hour: '2-digit',
                          minute: '2-digit'
                        })}
                      </span>
                    </div>

                    <div
                      className={`max-w-[85%] px-4 py-2.5 rounded-2xl text-sm leading-relaxed break-words shadow-md ${
                        msg.isIcebreaker
                          ? 'bg-gradient-to-r from-amber-500/30 to-rose-500/30 border border-amber-400/40 text-amber-100 font-medium'
                          : msg.isSelf
                          ? 'bg-gradient-to-r from-[#ff4370] to-[#ff6b93] text-white rounded-tr-none shadow-rose-950/40'
                          : 'bg-white text-rose-950 font-medium rounded-tl-none shadow-md border border-rose-200'
                      }`}
                    >
                      <span>{msg.text}</span>
                      {msg.isIcebreaker && (
                        <button
                          type="button"
                          onClick={handleRandomIcebreaker}
                          className="block mt-1.5 text-[11px] font-bold text-amber-200 hover:text-white underline cursor-pointer"
                        >
                          Skip this icebreaker
                        </button>
                      )}
                    </div>
                  </div>
                ))}

                {/* Partner Bouncy Soundwave Typing Indicator */}
                {partnerTyping && (
                  <div className="flex items-center gap-2 text-xs text-rose-300 italic px-2 py-1">
                    <span className="flex items-center gap-1">
                      <span className="w-1.5 h-1.5 rounded-full bg-[#ff4370] animate-bounce [animation-delay:-0.3s]" />
                      <span className="w-1.5 h-1.5 rounded-full bg-[#ff4370] animate-bounce [animation-delay:-0.15s]" />
                      <span className="w-1.5 h-1.5 rounded-full bg-[#ff4370] animate-bounce" />
                    </span>
                    <span>{matchData.partnerPseudonym} is typing...</span>
                  </div>
                )}

                <div ref={messagesEndRef} />
              </div>

              {/* Cooldown Lock Screen */}
              {cooldownSeconds > 0 && (
                <div className="p-3 bg-red-950/80 border-t border-red-500/40 text-center text-xs text-rose-100 flex items-center justify-center gap-2">
                  <Clock className="w-4 h-4 text-rose-300 animate-spin" />
                  <span>
                    Cooldown active: Messaging paused for <strong>{cooldownSeconds}s</strong>.
                  </span>
                </div>
              )}

              {/* Emoji Picker Row */}
              {showEmojiPicker && (
                <div className="px-4 py-2 bg-[#1c0812] border-t border-rose-500/20 flex items-center gap-2 overflow-x-auto">
                  {EMOJI_LIST.map((emoji) => (
                    <button
                      key={emoji}
                      onClick={() => {
                        setInputText((prev) => (prev + emoji).slice(0, 500));
                        setShowEmojiPicker(false);
                      }}
                      className="text-lg p-1 hover:scale-125 transition-transform cursor-pointer"
                    >
                      {emoji}
                    </button>
                  ))}
                </div>
              )}

              {/* Message Input Box */}
              <div className="p-3 border-t border-rose-500/20 bg-[#16060d]">
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setShowEmojiPicker(!showEmojiPicker)}
                    type="button"
                    title="Insert Emoji"
                    className="p-2 rounded-xl text-rose-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
                  >
                    <Smile className="w-5 h-5" />
                  </button>

                  <div className="relative flex-1">
                    <input
                      type="text"
                      placeholder={
                        cooldownSeconds > 0
                          ? `Cooldown active (${cooldownSeconds}s)...`
                          : 'Type a message in the lounge...'
                      }
                      value={inputText}
                      disabled={cooldownSeconds > 0}
                      onChange={handleInputChange}
                      onKeyDown={handleKeyDown}
                      maxLength={500}
                      className="w-full px-4 py-2.5 text-sm rounded-xl bg-white/5 border border-rose-500/30 text-white placeholder-rose-300/40 focus:outline-none focus:border-[#ff4370] transition-all disabled:opacity-50"
                    />
                    <span className="absolute right-3 top-2.5 text-[10px] text-rose-400 font-mono">
                      {inputText.length}/500
                    </span>
                  </div>

                  <button
                    onClick={handleSend}
                    disabled={!inputText.trim() || cooldownSeconds > 0}
                    className="p-2.5 rounded-xl bg-gradient-to-r from-[#ff4370] to-[#ff85a1] hover:opacity-90 text-white font-bold transition-all disabled:opacity-30 disabled:hover:scale-100 hover:scale-105 shadow-md shadow-rose-500/30 cursor-pointer"
                  >
                    <Send className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>

            {/* RIGHT COLUMN: MINI-GAMES & SOUNDBOARD TRAY (40% Desktop) */}
            <div className="w-full md:w-[380px] lg:w-[420px] flex flex-col h-full rounded-2xl bg-[#16060d]/85 backdrop-blur-xl border border-rose-500/25 shadow-2xl overflow-hidden shrink-0">
              {/* Tabs Switcher: Games vs Soundboard */}
              <div className="p-2 bg-[#1c0812]/80 border-b border-rose-500/20 flex items-center gap-1.5 shrink-0">
                <button
                  onClick={() => setActiveSideTab('games')}
                  className={`flex-1 py-2 px-3 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                    activeSideTab === 'games'
                      ? 'bg-gradient-to-r from-[#ff4370] to-[#ff85a1] text-white shadow-md shadow-rose-500/30'
                      : 'bg-white/5 hover:bg-white/10 text-rose-300'
                  }`}
                >
                  <Gamepad2 className="w-4 h-4" />
                  <span>Mini-Games</span>
                </button>

                <button
                  onClick={() => setActiveSideTab('soundboard')}
                  className={`flex-1 py-2 px-3 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                    activeSideTab === 'soundboard'
                      ? 'bg-gradient-to-r from-[#ff4370] to-[#ff85a1] text-white shadow-md shadow-rose-500/30'
                      : 'bg-white/5 hover:bg-white/10 text-rose-300'
                  }`}
                >
                  <Volume2 className="w-4 h-4" />
                  <span>Soundboard</span>
                </button>
              </div>

              {/* Tray Content */}
              <div className="flex-1 p-3 overflow-y-auto">
                {activeSideTab === 'games' ? (
                  activeGame === 'connect4' ? (
                    <Connect4Game
                      socketId={socketId}
                      myPseudonym={session.pseudonym}
                      partnerPseudonym={matchData.partnerPseudonym}
                      connect4State={connect4State}
                      onMakeMove={onMakeConnect4Move}
                      onRematch={() => onChallengeGame('connect4')}
                      onCloseGame={onEndGame}
                    />
                  ) : activeGame === 'doodle' ? (
                    <DoodleGame
                      doodleState={doodleState}
                      onSendStroke={onSendDoodleStroke}
                      onClearCanvas={onClearDoodleCanvas}
                      onGuess={onGuessDoodle}
                      onCloseGame={onEndGame}
                      incomingStroke={incomingStroke}
                      incomingClear={incomingClear}
                    />
                  ) : (
                    /* Mini-Game Selection Menu */
                    <div className="flex flex-col h-full justify-center p-2 space-y-3">
                      <div className="text-center mb-2">
                        <h4 className="text-sm font-black text-white">Challenge Your Peer</h4>
                        <p className="text-[11px] text-rose-300/70">Pick a game to challenge {matchData.partnerPseudonym}</p>
                      </div>

                      {/* Connect-4 Card */}
                      <motion.button
                        whileHover={{ scale: 1.02 }}
                        whileTap={{ scale: 0.98 }}
                        onClick={() => onChallengeGame('connect4')}
                        className="p-4 rounded-2xl bg-gradient-to-r from-white/5 to-white/10 hover:border-rose-400/50 border border-rose-500/20 text-left transition-all cursor-pointer group shadow-lg"
                      >
                        <div className="flex items-center gap-3">
                          <div className="w-12 h-12 rounded-xl bg-gradient-to-tr from-[#ff4370] to-[#ff85a1] flex items-center justify-center text-2xl shadow-md group-hover:scale-110 transition-transform">
                            🔴
                          </div>
                          <div className="flex-1">
                            <h5 className="font-black text-sm text-white group-hover:text-[#ff85a1] transition-colors">
                              Connect-4 Blitz
                            </h5>
                            <p className="text-[11px] text-rose-300/80">Turn-based 7x6 drop grid. Connect 4 to win!</p>
                          </div>
                        </div>
                      </motion.button>

                      {/* Quick Doodle Card */}
                      <motion.button
                        whileHover={{ scale: 1.02 }}
                        whileTap={{ scale: 0.98 }}
                        onClick={() => onChallengeGame('doodle')}
                        className="p-4 rounded-2xl bg-gradient-to-r from-white/5 to-white/10 hover:border-rose-400/50 border border-rose-500/20 text-left transition-all cursor-pointer group shadow-lg"
                      >
                        <div className="flex items-center gap-3">
                          <div className="w-12 h-12 rounded-xl bg-gradient-to-tr from-amber-500 to-rose-500 flex items-center justify-center text-2xl shadow-md group-hover:scale-110 transition-transform">
                            🎨
                          </div>
                          <div className="flex-1">
                            <h5 className="font-black text-sm text-white group-hover:text-amber-300 transition-colors">
                              Real-Time Quick Doodle
                            </h5>
                            <p className="text-[11px] text-rose-300/80">Canvas Pictionary with funny college prompts!</p>
                          </div>
                        </div>
                      </motion.button>
                    </div>
                  )
                ) : (
                  /* Soundboard Tab */
                  <Soundboard onTriggerSound={onTriggerSoundboard} activeSoundId={activeSoundId} />
                )}
              </div>
            </div>
          </>
        )}
      </div>

      {/* FIRST-TIME COMMUNITY RULES MODAL */}
      {showRulesModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
          <div className="p-6 rounded-3xl bg-[#1a080f] border border-rose-500/30 max-w-sm w-full text-rose-50 shadow-2xl">
            <div className="w-12 h-12 rounded-2xl bg-rose-500/20 border border-rose-500/40 text-rose-300 flex items-center justify-center mx-auto mb-4">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <h3 className="text-base font-black text-center text-white mb-2">
              Campus Community Rules
            </h3>
            <ul className="text-xs text-rose-200/90 space-y-2 mb-5 list-disc pl-4">
              <li>Be kind and respectful to fellow students.</li>
              <li>Do not share or ask for personal info, phone numbers, or social handles.</li>
              <li>No sexual, explicit, or harassing talk.</li>
              <li>Violations trigger automatic chat termination and account bans.</li>
            </ul>
            <div className="flex items-center gap-2">
              <button
                onClick={() => setShowRulesModal(false)}
                className="flex-1 py-2 px-3 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-bold text-rose-200 transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={handleAcceptRules}
                className="flex-1 py-2 px-3 rounded-xl bg-[#ff4370] hover:bg-[#ff5c8a] text-xs font-bold text-white shadow-lg transition-colors cursor-pointer"
              >
                I Agree, Find a chat
              </button>
            </div>
          </div>
        </div>
      )}

      {/* REPORT & BLOCK MODAL */}
      {showReportModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
          <div className="p-6 rounded-3xl bg-[#1a080f] border border-red-500/40 max-w-sm w-full text-rose-50 shadow-2xl">
            <div className="w-12 h-12 rounded-2xl bg-red-600/20 border border-red-500/40 text-red-400 flex items-center justify-center mx-auto mb-4">
              <AlertOctagon className="w-6 h-6" />
            </div>

            <h3 className="text-base font-black text-center text-white mb-1">
              Report & Block Stranger
            </h3>
            <p className="text-xs text-rose-300/80 text-center mb-4 leading-relaxed">
              This immediately terminates the room and permanently prevents you from ever matching again.
            </p>

            <div className="mb-4">
              <label className="block text-xs font-bold text-rose-300 mb-1.5">Reason</label>
              <select
                value={reportReason}
                onChange={(e) => setReportReason(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-xl bg-white/10 border border-rose-500/30 text-white focus:outline-none"
              >
                <option value="Inappropriate behavior or harassment" className="bg-[#1a080f]">
                  Inappropriate behavior or harassment
                </option>
                <option value="Attempted contact detail / handle solicitation" className="bg-[#1a080f]">
                  Attempted contact / handle solicitation
                </option>
                <option value="Demographic or gender interrogation" className="bg-[#1a080f]">
                  Demographic or gender interrogation
                </option>
                <option value="Spam or advertising" className="bg-[#1a080f]">
                  Spam or advertising
                </option>
              </select>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={() => setShowReportModal(false)}
                className="flex-1 py-2 px-3 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-bold text-rose-200 transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={() => {
                  setShowReportModal(false);
                  onReportAndBlock(reportReason);
                }}
                className="flex-1 py-2 px-3 rounded-xl bg-red-600 hover:bg-red-500 text-xs font-bold text-white shadow-lg shadow-red-600/30 transition-colors cursor-pointer"
              >
                Block & Terminate
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
