import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import {
  Gamepad2,
  Volume2,
  VolumeX,
  FastForward,
  AlertOctagon,
  ShieldCheck,
  Users,
  Clock,
  Sun,
  Moon,
  PanelRightClose,
  PanelRightOpen,
  MessageSquare,
  Loader2,
  X,
  ZapOff,
  Coins,
} from 'lucide-react';
import { LazyGameStage } from '../games3d/LazyGameStage.js';
import { computeCoinFlipWinner } from '../games3d/adapters.js';
import type { QualityPreference } from '../lib/quality.js';
import {
  UserSession,
  ChatMessage,
  ModerationWarning,
  QueueStatus,
  MatchData,
  Connect4State,
  DoodleState,
  GameChallenge,
  GameType,
} from '../types.js';
import { CAMPUS_ICEBREAKERS } from '../data/campusData.js';
import { Connect4Game } from './Connect4Game.js';
import { DoodleGame } from './DoodleGame.js';
import { Soundboard } from './Soundboard.js';
import { ChatThread } from './chat/ChatThread.js';
import { ChatComposer } from './chat/ChatComposer.js';
import {
  Button,
  IconButton,
  Card,
  Badge,
  Tabs,
  Modal,
  Toast,
  Skeleton,
  Avatar,
  OdometerCounter,
  TiltCard,
} from './ui/index.js';
import { ThemeMode } from '../hooks/useTheme.js';

interface LoungeProps {
  socketId: string;
  session: UserSession;
  stats: QueueStatus;
  inQueue: boolean;
  isConnected: boolean;
  matchData: MatchData | null;
  messages: ChatMessage[];
  partnerTyping: boolean;
  moderationWarning: ModerationWarning | null;
  cooldownSeconds: number;
  isMuted: boolean;
  reduceEffects?: boolean;
  onToggleReduceEffects?: () => void;
  qualityPreference?: QualityPreference;
  onChangeQuality?: (q: QualityPreference) => void;
  theme: ThemeMode;
  activeGame: GameType;
  connect4State: Connect4State | null;
  doodleState: DoodleState | null;
  incomingStroke: any;
  incomingClear: boolean;
  gameChallenge: GameChallenge | null;
  activeSoundId: string | null;
  onToggleTheme: () => void;
  onToggleMute: () => void;
  onJoinQueue: () => void;
  onLeaveQueue: () => void;
  onSendMessage: (text: string) => void;
  onReactMessage: (messageId: string, emoji: string) => void;
  onSendTyping: (isTyping: boolean) => void;
  onSkipPartner: () => void;
  onReportAndBlock: (reason: string) => void;
  onUncomfortableLeave: () => void;
  onSendIcebreaker: (question: string) => void;
  onChallengeGame: (gameType: NonNullable<GameType>) => void;
  onAcceptGame: (gameType: NonNullable<GameType>) => void;
  onDeclineGame: () => void;
  onMakeConnect4Move: (col: number) => void;
  onSendDoodleStroke: (strokeData: any) => void;
  onClearDoodleCanvas: () => void;
  onGuessDoodle: (guessText: string) => void;
  onTriggerSoundboard: (soundId: string) => void;
  onEndGame: () => void;
  customGameTray?: React.ReactNode;
}

export const Lounge: React.FC<LoungeProps> = ({
  socketId,
  session,
  stats,
  inQueue,
  isConnected,
  matchData,
  messages,
  partnerTyping,
  moderationWarning,
  cooldownSeconds,
  isMuted,
  reduceEffects = false,
  onToggleReduceEffects,
  qualityPreference = 'auto',
  onChangeQuality,
  theme,
  activeGame,
  connect4State,
  doodleState,
  incomingStroke,
  incomingClear,
  gameChallenge,
  activeSoundId,
  onToggleTheme,
  onToggleMute,
  onJoinQueue,
  onLeaveQueue,
  onSendMessage,
  onReactMessage,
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
  customGameTray,
}) => {
  const [activeSideTab, setActiveSideTab] = useState<'games' | 'soundboard'>('games');
  const [sideOpen, setSideOpen] = useState(true);
  const [mobileSheetOpen, setMobileSheetOpen] = useState(false);
  const [showReportModal, setShowReportModal] = useState(false);
  const [showPrivacyModal, setShowPrivacyModal] = useState(false);
  const [showSkipConfirm, setShowSkipConfirm] = useState(false);
  const [rulesAccepted, setRulesAccepted] = useState(
    () => typeof window !== 'undefined' && localStorage.getItem('campus_rules_accepted') === 'true'
  );
  const [showRulesModal, setShowRulesModal] = useState(false);
  const [reportReason, setReportReason] = useState(
    'Inappropriate behavior or community guidelines violation'
  );

  useEffect(() => {
    if (activeGame) {
      setSideOpen(true);
      setMobileSheetOpen(true);
    }
  }, [activeGame]);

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

  const handleRandomIcebreaker = () => {
    const q = CAMPUS_ICEBREAKERS[Math.floor(Math.random() * CAMPUS_ICEBREAKERS.length)];
    onSendIcebreaker(q);
  };

  const [coinFlipSeed, setCoinFlipSeed] = useState<string | null>(null);
  const lastIncomingMessage = [...messages].reverse().find((m) => !m.isSelf);

  const renderSideTray = () => (
    <div className="flex flex-col h-full">
      <div className="p-2 border-b border-white/20 dark:border-white/10 shrink-0">
        <Tabs
          activeId={activeSideTab}
          onChange={(id) => setActiveSideTab(id as 'games' | 'soundboard')}
          items={[
            { id: 'games', label: 'Games', icon: <Gamepad2 className="w-3.5 h-3.5" aria-hidden="true" /> },
            { id: 'soundboard', label: 'Soundboard', icon: <Volume2 className="w-3.5 h-3.5" aria-hidden="true" /> },
          ]}
        />
      </div>

      <div className="flex-1 p-3 overflow-y-auto">
        {activeSideTab === 'games' ? (
          activeGame === 'connect4' ? (
            <Connect4Game
              socketId={socketId}
              myPseudonym={session.pseudonym}
              partnerPseudonym={matchData?.partnerPseudonym || 'Peer'}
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
          ) : customGameTray ? (
            customGameTray
          ) : (
            <div className="space-y-2">
              <div className="text-center py-1">
                <h4 className="text-sm font-semibold text-slate-900 dark:text-white">
                  Play a mini-game
                </h4>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Challenge {matchData?.partnerPseudonym}
                </p>
                <div className="mt-2 flex flex-col items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setCoinFlipSeed(`${Date.now()}-${Math.random().toString(36).slice(2, 6)}`)}
                    className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full glass-pill text-[11px] font-semibold text-amber-600 dark:text-amber-300 hover:bg-amber-500/15 cursor-pointer"
                  >
                    <Coins className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{coinFlipSeed ? 'Flip again' : 'Who starts? Flip coin'}</span>
                  </button>
                  {coinFlipSeed && (
                    <div className="w-full space-y-1">
                      <LazyGameStage
                        gameType="coin-flip"
                        state={{
                          seed: coinFlipSeed,
                          winner: computeCoinFlipWinner(
                            coinFlipSeed,
                            socketId || 'me',
                            matchData?.partnerPseudonym || 'partner'
                          ),
                        }}
                        socketId={socketId}
                        reduceEffects={reduceEffects}
                        heightClassName="h-24"
                      />
                      <p className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                        Result:{' '}
                        {computeCoinFlipWinner(
                          coinFlipSeed,
                          socketId || 'me',
                          matchData?.partnerPseudonym || 'partner'
                        ) === 'me'
                          ? 'You go first!'
                          : `${matchData?.partnerPseudonym || 'Partner'} goes first!`}
                      </p>
                    </div>
                  )}
                </div>
              </div>
              {(
                [
                  { id: 'wyr', icon: '🤔', title: 'Would You Rather', desc: '6 fun questions & match score' },
                  { id: 'emoji-cinema', icon: '🎬', title: 'Malayalam Cinema Emoji', desc: 'Guess films from emoji clues' },
                  { id: 'trivia', icon: '🧠', title: 'Trivia Duel', desc: 'Best of 7 (KTU, cricket, movies, GK)' },
                  { id: 'typing-race', icon: '⌨️', title: 'Typing Race', desc: 'Live WPM & accuracy sprint' },
                  { id: 'two-truths', icon: '🎭', title: 'Two Truths & a Lie', desc: 'Write 3 statements, spot the lie' },
                  { id: 'word-chain', icon: '🔤', title: 'Word Chain', desc: 'English & Manglish chain (15s)' },
                  { id: 'connect4', icon: '🔴', title: 'Connect-4', desc: 'Turn-based 7×6 grid' },
                  { id: 'doodle', icon: '🎨', title: 'Quick Doodle', desc: 'Draw & guess prompts' },
                  { id: 'tictactoe', icon: '❌', title: 'Tic-Tac-Toe', desc: 'Classic 3×3 warm-up' },
                  { id: 'rps', icon: '✊', title: 'Rock-Paper-Scissors', desc: 'Best of 5 quick match' },
                ] as Array<{ id: NonNullable<GameType>; icon: string; title: string; desc: string }>
              ).map((g) => (
                <TiltCard
                  key={g.id}
                  onClick={() => onChallengeGame(g.id)}
                  className="w-full p-2.5 rounded-card glass hover:border-indigo-400 text-left flex items-center gap-3"
                >
                  <span className="text-xl" aria-hidden="true">{g.icon}</span>
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-slate-900 dark:text-white truncate">
                      {g.title}
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                      {g.desc}
                    </div>
                  </div>
                </TiltCard>
              ))}
            </div>
          )
        ) : (
          <Soundboard onTriggerSound={onTriggerSoundboard} activeSoundId={activeSoundId} />
        )}
      </div>
    </div>
  );

  return (
    <div className="relative z-10 w-screen h-screen overflow-hidden text-slate-900 dark:text-slate-100 flex flex-col">
      <div className="sr-only" aria-live="polite">
        {lastIncomingMessage ? `${lastIncomingMessage.senderPseudonym}: ${lastIncomingMessage.text}` : ''}
      </div>

      {!isConnected && (
        <div className="fixed bottom-4 left-4 z-50">
          <Toast variant="warning" message="Connection lost. Reconnecting to Chumma Chat..." />
        </div>
      )}

      {/* SLIM GLASS TOP BAR */}
      <header className="glass-strong px-4 py-2.5 flex items-center justify-between gap-3 shrink-0 z-20">
        <div className="flex items-center gap-2.5 min-w-0">
          <motion.div layoutId="user-avatar">
            <Avatar emoji={session.avatarEmoji} label="Your avatar" />
          </motion.div>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="font-semibold text-sm text-slate-900 dark:text-white truncate">
                {session.pseudonym}
              </span>
              <Badge variant="accent" className="hidden sm:inline-flex">
                Chumma Chat
              </Badge>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {matchData ? 'In active chat' : inQueue ? 'Finding someone...' : 'Just chat.'}
            </p>
          </div>
        </div>

        <div className="hidden lg:flex items-center gap-4 glass-pill px-3.5 py-1 text-xs text-slate-600 dark:text-slate-300">
          <span className="flex items-center gap-1.5">
            <Users className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
            <strong className="text-slate-900 dark:text-white">
              <OdometerCounter value={stats.onlineCount} />
            </strong>{' '}
            online
          </span>
          <span className="h-3 w-px bg-slate-300 dark:bg-slate-700" />
          <span>
            <strong className="text-slate-900 dark:text-white">
              <OdometerCounter value={stats.queueCount} />
            </strong>{' '}
            in queue
          </span>
          <span className="h-3 w-px bg-slate-300 dark:bg-slate-700" />
          <span>
            <strong className="text-slate-900 dark:text-white">
              <OdometerCounter value={stats.activeChatsCount} />
            </strong>{' '}
            active chats
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          {onChangeQuality && (
            <select
              aria-label="Visual effects quality"
              value={qualityPreference}
              onChange={(e) => onChangeQuality(e.target.value as QualityPreference)}
              className="hidden sm:inline-block glass-pill px-2.5 py-1 text-[11px] font-medium text-slate-700 dark:text-slate-200 cursor-pointer focus:outline-none focus:ring-2 focus:ring-indigo-500"
            >
              <option value="auto">Effects: Auto</option>
              <option value="high">Effects: High</option>
              <option value="medium">Effects: Medium</option>
              <option value="low">Effects: Low</option>
              <option value="off">Effects: Off</option>
            </select>
          )}
          {onToggleReduceEffects && (
            <IconButton
              label={reduceEffects ? 'Enable effects' : 'Reduce effects'}
              onClick={onToggleReduceEffects}
            >
              <ZapOff className={`w-4 h-4 ${reduceEffects ? 'text-indigo-600 dark:text-indigo-400' : ''}`} />
            </IconButton>
          )}

          <IconButton label="Privacy and community rules" onClick={() => setShowPrivacyModal(true)}>
            <ShieldCheck className="w-4 h-4" />
          </IconButton>

          <IconButton
            label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
            onClick={onToggleTheme}
          >
            {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </IconButton>

          <IconButton label={isMuted ? 'Unmute audio' : 'Mute audio'} onClick={onToggleMute}>
            {isMuted ? <VolumeX className="w-4 h-4 text-red-600 dark:text-red-400" /> : <Volume2 className="w-4 h-4" />}
          </IconButton>

          {matchData && (
            <>
              <IconButton
                label={sideOpen ? 'Collapse side panel' : 'Expand side panel'}
                onClick={() => setSideOpen((prev) => !prev)}
                className="hidden md:inline-flex"
              >
                {sideOpen ? <PanelRightClose className="w-4 h-4" /> : <PanelRightOpen className="w-4 h-4" />}
              </IconButton>
              <Button variant="secondary" size="sm" onClick={() => setMobileSheetOpen(true)} className="md:hidden">
                <Gamepad2 className="w-4 h-4" aria-hidden="true" />
                <span>Play</span>
              </Button>
            </>
          )}

          {!inQueue && !matchData && (
            <Button size="sm" onClick={handleFindChatClick}>
              Find a chat
            </Button>
          )}
        </div>
      </header>

      {/* MAIN WORKSPACE */}
      <main className="flex-1 flex overflow-hidden p-0 sm:p-4 gap-4 justify-center relative">
        {inQueue && !matchData && (
          <div className="flex-1 flex items-center justify-center p-4">
            <Card strong className="max-w-sm w-full text-center space-y-4">
              <div className="w-12 h-12 rounded-full bg-indigo-500/15 border border-indigo-400/30 text-indigo-600 dark:text-indigo-400 flex items-center justify-center mx-auto">
                <Loader2 className="w-6 h-6 animate-spin" aria-hidden="true" />
              </div>
              <div>
                <h2 className="text-base font-semibold text-slate-900 dark:text-white">Finding someone...</h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">Looking for an anonymous peer to chat with.</p>
              </div>
              <div className="space-y-2 pt-2">
                <Skeleton className="h-3 w-3/4 mx-auto" />
                <Skeleton className="h-3 w-1/2 mx-auto" />
              </div>
              <Button variant="secondary" className="w-full" onClick={onLeaveQueue}>
                Cancel
              </Button>
            </Card>
          </div>
        )}

        {!inQueue && !matchData && (
          <div className="flex-1 flex items-center justify-center p-4">
            <Card strong className="max-w-md w-full text-center space-y-4">
              <Avatar emoji={session.avatarEmoji} size="lg" className="mx-auto" />
              <div>
                <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
                  Welcome, {session.pseudonym}
                </h2>
                <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
                  Start an anonymous 1-to-1 chat, play 3D mini-games, or share a soundboard reaction.
                </p>
              </div>
              <Button size="lg" className="w-full" onClick={handleFindChatClick}>
                <MessageSquare className="w-4 h-4" aria-hidden="true" />
                <span>Find a chat</span>
              </Button>
            </Card>
          </div>
        )}

        {matchData && (
          <div className="w-full max-w-[1360px] flex gap-4 h-full mx-auto">
            {/* CENTERED GLASS CHAT CARD (max-w ~960px) */}
            <section
              aria-label="Chat conversation"
              className="flex-1 max-w-[960px] mx-auto flex flex-col h-full glass-strong glass-grain sm:rounded-card overflow-hidden min-w-0"
            >
              {/* Partner Header with Glowing Ring + Mini Idukki Link Arc */}
              <div className="glass-strong px-4 py-3 border-b border-white/20 dark:border-white/10 flex items-center justify-between gap-3 shrink-0">
                <div className="flex items-center gap-3 min-w-0">
                  <div
                    className={`rounded-full p-0.5 transition-all ${
                      partnerTyping
                        ? 'ring-2 ring-indigo-400 animate-pulse'
                        : isConnected
                        ? 'ring-2 ring-emerald-400/80'
                        : 'ring-2 ring-amber-400 animate-pulse'
                    }`}
                  >
                    <Avatar emoji={matchData.partnerEmoji || '🦉'} label="Peer avatar" />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-sm text-slate-900 dark:text-white truncate">
                        {matchData.partnerPseudonym}
                      </span>
                      <span
                        title="Connected via Idukki link"
                        className="hidden sm:inline-flex items-center gap-1 text-[10px] font-medium text-indigo-600 dark:text-indigo-300 glass-pill px-2 py-0.5"
                      >
                        <svg viewBox="0 0 24 12" className="w-4 h-2.5" aria-hidden="true">
                          <motion.path
                            d="M2 10 Q12 0 22 10"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2"
                            strokeLinecap="round"
                            initial={{ pathLength: 0 }}
                            animate={{ pathLength: 1 }}
                            transition={{ duration: 0.9 }}
                          />
                        </svg>
                        Idukki link
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {partnerTyping ? 'Typing...' : 'Anonymous peer'}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-1.5">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={onUncomfortableLeave}
                    title="End chat immediately without penalty"
                  >
                    I&apos;m uncomfortable
                  </Button>
                  <Button variant="secondary" size="sm" onClick={() => setShowSkipConfirm(true)}>
                    <FastForward className="w-3.5 h-3.5" aria-hidden="true" />
                    <span className="hidden sm:inline">Next (ESC)</span>
                  </Button>
                  <IconButton
                    label="Report and block peer"
                    variant="danger"
                    onClick={() => setShowReportModal(true)}
                  >
                    <AlertOctagon className="w-4 h-4" />
                  </IconButton>
                </div>
              </div>

              {/* Game Challenge Banner */}
              {gameChallenge && (
                <div className="mx-4 mt-3 p-3 rounded-control bg-indigo-500/15 border border-indigo-400/30 flex items-center justify-between gap-3 text-xs">
                  <span className="text-slate-800 dark:text-slate-100">
                    <strong>{gameChallenge.challengerPseudonym}</strong> invited you to play{' '}
                    <strong className="uppercase">{gameChallenge.gameType}</strong>
                  </span>
                  <div className="flex items-center gap-2">
                    <Button variant="secondary" size="sm" onClick={onDeclineGame}>
                      Decline
                    </Button>
                    <Button size="sm" onClick={() => onAcceptGame(gameChallenge.gameType)}>
                      Accept
                    </Button>
                  </div>
                </div>
              )}

              {/* Soft-red glass moderation banner */}
              {moderationWarning && (
                <div className="mx-4 mt-3">
                  <Toast
                    variant="danger"
                    title="Safety notice"
                    message={
                      moderationWarning.infractionCount
                        ? `${moderationWarning.message} (Strike ${moderationWarning.infractionCount}/3)`
                        : moderationWarning.message
                    }
                  />
                </div>
              )}

              <ChatThread
                messages={messages}
                partnerPseudonym={matchData.partnerPseudonym}
                partnerEmoji={matchData.partnerEmoji}
                partnerTyping={partnerTyping}
                onReact={onReactMessage}
                onSendIcebreaker={onSendIcebreaker}
              />

              {cooldownSeconds > 0 && (
                <div className="px-4 py-2 bg-red-500/15 border-t border-red-400/30 text-xs text-red-700 dark:text-red-200 flex items-center justify-center gap-2">
                  <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Cooldown active: messaging paused for {cooldownSeconds}s.</span>
                </div>
              )}

              <ChatComposer
                disabled={!isConnected}
                cooldownSeconds={cooldownSeconds}
                onSend={onSendMessage}
                onTyping={onSendTyping}
                onBreakIce={handleRandomIcebreaker}
                onOpenGames={() => {
                  setActiveSideTab('games');
                  setSideOpen(true);
                  setMobileSheetOpen(true);
                }}
                onOpenSoundboard={() => {
                  setActiveSideTab('soundboard');
                  setSideOpen(true);
                  setMobileSheetOpen(true);
                }}
              />
            </section>

            {/* Desktop Collapsible Glass Side Panel */}
            {sideOpen && (
              <aside
                aria-label="Games and soundboard"
                className="hidden md:flex w-[360px] lg:w-[400px] flex-col h-full glass-strong glass-grain rounded-card overflow-hidden shrink-0"
              >
                {renderSideTray()}
              </aside>
            )}

            {/* Mobile Bottom Sheet */}
            {mobileSheetOpen && (
              <div className="md:hidden fixed inset-0 z-40 bg-slate-950/50 flex flex-col justify-end">
                <div className="glass-strong rounded-t-card h-[78vh] flex flex-col overflow-hidden">
                  <div className="px-4 py-2 border-b border-white/20 dark:border-white/10 flex items-center justify-between">
                    <span className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                      Games &amp; Soundboard
                    </span>
                    <IconButton label="Close tray" onClick={() => setMobileSheetOpen(false)}>
                      <X className="w-4 h-4" />
                    </IconButton>
                  </div>
                  <div className="flex-1 overflow-hidden">{renderSideTray()}</div>
                </div>
              </div>
            )}
          </div>
        )}
      </main>

      {/* Modals */}
      <Modal open={showPrivacyModal} onClose={() => setShowPrivacyModal(false)} title="Privacy & Community Rules">
        <div className="space-y-3 text-xs text-slate-600 dark:text-slate-300">
          <p>
            <strong>What we store:</strong> No accounts, no emails. We store only a random device ID cookie and a salted hash of your IP address in memory to enforce rate limits and bans.
          </p>
          <p>
            <strong>Reports:</strong> Report &amp; Block attaches the last 10 messages for moderator review and auto-purges after 7 days.
          </p>
        </div>
      </Modal>

      <Modal open={showRulesModal} onClose={() => setShowRulesModal(false)} title="Community Rules">
        <ul className="text-xs text-slate-600 dark:text-slate-300 space-y-2 mb-5 list-disc pl-4">
          <li>Be kind and respectful.</li>
          <li>Never share or ask for personal info, gender, phone numbers, or social handles.</li>
          <li>Sexual, explicit, or harassing content leads to immediate termination and bans.</li>
        </ul>
        <div className="flex items-center justify-end gap-2">
          <Button variant="secondary" onClick={() => setShowRulesModal(false)}>Cancel</Button>
          <Button onClick={handleAcceptRules}>I Agree, Find a chat</Button>
        </div>
      </Modal>

      <Modal open={showSkipConfirm} onClose={() => setShowSkipConfirm(false)} title="Leave current chat?">
        <p className="text-xs text-slate-600 dark:text-slate-300 mb-5">
          This will end your chat with {matchData?.partnerPseudonym} and find someone new.
        </p>
        <div className="flex items-center justify-end gap-2">
          <Button variant="secondary" onClick={() => setShowSkipConfirm(false)}>Stay</Button>
          <Button onClick={() => { setShowSkipConfirm(false); onSkipPartner(); }}>
            Find next chat
          </Button>
        </div>
      </Modal>

      <Modal open={showReportModal} onClose={() => setShowReportModal(false)} title="Report & Block">
        <p className="text-xs text-slate-600 dark:text-slate-300 mb-4">
          This immediately ends the chat, attaches the last 10 messages for moderator review (purged after 7 days), and ensures you are never paired again.
        </p>
        <select
          aria-label="Reason for report"
          value={reportReason}
          onChange={(e) => setReportReason(e.target.value)}
          className="w-full px-3 py-2 text-xs rounded-control bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 mb-5"
        >
          <option value="Inappropriate behavior or harassment">Inappropriate behavior or harassment</option>
          <option value="Attempted contact / handle solicitation">Attempted contact / handle solicitation</option>
          <option value="Sexual or explicit content">Sexual or explicit content</option>
          <option value="Spam or advertising">Spam or advertising</option>
        </select>
        <div className="flex items-center justify-end gap-2">
          <Button variant="secondary" onClick={() => setShowReportModal(false)}>Cancel</Button>
          <Button variant="danger" onClick={() => { setShowReportModal(false); onReportAndBlock(reportReason); }}>
            Report &amp; Block
          </Button>
        </div>
      </Modal>
    </div>
  );
};
