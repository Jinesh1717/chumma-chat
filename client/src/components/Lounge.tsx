import React, { useState, useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import {
  Send,
  Gamepad2,
  Volume2,
  VolumeX,
  FastForward,
  AlertOctagon,
  ShieldCheck,
  Smile,
  Users,
  Clock,
  Sun,
  Moon,
  PanelRightClose,
  PanelRightOpen,
  MessageSquare,
  Sparkles,
  Loader2,
  X,
  ZapOff,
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
  GameType,
} from '../types.js';
import { CAMPUS_ICEBREAKERS } from '../data/campusData.js';
import { Connect4Game } from './Connect4Game.js';
import { DoodleGame } from './DoodleGame.js';
import { Soundboard } from './Soundboard.js';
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

const EMOJI_LIST = ['🎓', '⚡', '📚', '☕', '🚀', '🔥', '👀', '🎉', '💡', '🍜', '🏏', '🎬'];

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
  const [inputText, setInputText] = useState('');
  const [activeSideTab, setActiveSideTab] = useState<'games' | 'soundboard'>('games');
  const [sideOpen, setSideOpen] = useState(true);
  const [mobileSheetOpen, setMobileSheetOpen] = useState(false);
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const [showReportModal, setShowReportModal] = useState(false);
  const [showPrivacyModal, setShowPrivacyModal] = useState(false);
  const [showSkipConfirm, setShowSkipConfirm] = useState(false);
  const [rulesAccepted, setRulesAccepted] = useState(() => {
    return typeof window !== 'undefined' && localStorage.getItem('campus_rules_accepted') === 'true';
  });
  const [showRulesModal, setShowRulesModal] = useState(false);
  const [reportReason, setReportReason] = useState(
    'Inappropriate behavior or community guidelines violation'
  );

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const typingTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, partnerTyping]);

  // Open mobile sheet automatically if a game starts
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

  const handleRandomIcebreaker = () => {
    const q = CAMPUS_ICEBREAKERS[Math.floor(Math.random() * CAMPUS_ICEBREAKERS.length)];
    onSendIcebreaker(q);
  };

  const lastIncomingMessage = [...messages].reverse().find((m) => !m.isSelf);

  const renderSideTray = () => (
    <div className="flex flex-col h-full">
      <div className="p-2 border-b border-slate-200 dark:border-slate-800 shrink-0">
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
                  className="w-full p-2.5 rounded-card bg-slate-50 dark:bg-slate-800/60 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700 text-left flex items-center gap-3"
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
    <div className="w-screen h-screen overflow-hidden bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex flex-col">
      {/* Screen-reader live region for incoming messages */}
      <div className="sr-only" aria-live="polite">
        {lastIncomingMessage ? `${lastIncomingMessage.senderPseudonym}: ${lastIncomingMessage.text}` : ''}
      </div>

      {/* Reconnect Toast */}
      {!isConnected && (
        <div className="fixed bottom-4 left-4 z-50">
          <Toast variant="warning" message="Connection lost. Reconnecting to Campus Lounge..." />
        </div>
      )}

      {/* SLIM TOP BAR */}
      <header className="px-4 py-2.5 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3 shrink-0">
        {/* User badge */}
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
              {matchData ? 'In active chat' : inQueue ? 'Finding someone...' : 'Ready'}
            </p>
          </div>
        </div>

        {/* Live Counters */}
        <div className="hidden lg:flex items-center gap-4 px-3 py-1 rounded-control bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 text-xs text-slate-600 dark:text-slate-300">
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

        {/* Actions */}
        <div className="flex items-center gap-2">
          {matchData && (
            <Button variant="secondary" size="sm" onClick={handleRandomIcebreaker}>
              <Sparkles className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" aria-hidden="true" />
              <span className="hidden sm:inline">Break the Ice</span>
            </Button>
          )}

          {onToggleReduceEffects && (
            <IconButton
              label={reduceEffects ? 'Enable motion effects' : 'Reduce motion effects'}
              onClick={onToggleReduceEffects}
            >
              <ZapOff className={`w-4 h-4 ${reduceEffects ? 'text-indigo-600 dark:text-indigo-400' : ''}`} />
            </IconButton>
          )}

          <IconButton
            label="Privacy and community rules"
            onClick={() => setShowPrivacyModal(true)}
          >
            <ShieldCheck className="w-4 h-4" />
          </IconButton>

          <IconButton
            label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
            onClick={onToggleTheme}
          >
            {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </IconButton>

          <IconButton
            label={isMuted ? 'Unmute audio' : 'Mute audio'}
            onClick={onToggleMute}
          >
            {isMuted ? (
              <VolumeX className="w-4 h-4 text-red-600 dark:text-red-400" />
            ) : (
              <Volume2 className="w-4 h-4" />
            )}
          </IconButton>

          {matchData && (
            <>
              <IconButton
                label={sideOpen ? 'Collapse side panel' : 'Expand side panel'}
                onClick={() => setSideOpen((prev) => !prev)}
                className="hidden md:inline-flex"
              >
                {sideOpen ? (
                  <PanelRightClose className="w-4 h-4" />
                ) : (
                  <PanelRightOpen className="w-4 h-4" />
                )}
              </IconButton>
              <Button
                variant="secondary"
                size="sm"
                onClick={() => setMobileSheetOpen(true)}
                className="md:hidden"
              >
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

      {/* MAIN CONTENT */}
      <main className="flex-1 flex overflow-hidden p-3 sm:p-4 gap-4 relative">
        {/* CALM QUEUE STATE */}
        {inQueue && !matchData && (
          <div className="flex-1 flex items-center justify-center">
            <Card className="max-w-sm w-full text-center space-y-4">
              <div className="w-12 h-12 rounded-full bg-indigo-50 dark:bg-indigo-950/60 border border-indigo-200 dark:border-indigo-800 text-indigo-600 dark:text-indigo-400 flex items-center justify-center mx-auto">
                <Loader2 className="w-6 h-6 animate-spin" aria-hidden="true" />
              </div>
              <div>
                <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                  Finding someone...
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  Finding someone to chat with...
                </p>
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

        {/* IDLE STATE */}
        {!inQueue && !matchData && (
          <div className="flex-1 flex items-center justify-center">
            <Card className="max-w-md w-full text-center space-y-4">
              <Avatar emoji={session.avatarEmoji} size="lg" className="mx-auto" />
              <div>
                <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
                  Welcome, {session.pseudonym}
                </h2>
                <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
                  Start an anonymous text chat with a fellow student, play quick mini-games, or share a soundboard reaction.
                </p>
              </div>
              <Button size="lg" className="w-full" onClick={handleFindChatClick}>
                <MessageSquare className="w-4 h-4" aria-hidden="true" />
                <span>Find a chat</span>
              </Button>
            </Card>
          </div>
        )}

        {/* ACTIVE CHAT + SIDE PANEL */}
        {matchData && (
          <>
            {/* Chat Pane */}
            <section
              aria-label="Chat conversation"
              className="flex-1 flex flex-col h-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-card shadow-card overflow-hidden min-w-0"
            >
              {/* Peer Header */}
              <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3 shrink-0">
                <div className="flex items-center gap-2.5 min-w-0">
                  <Avatar emoji={matchData.partnerEmoji || '🦉'} label="Peer avatar" />
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-sm text-slate-900 dark:text-white truncate">
                        {matchData.partnerPseudonym}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 dark:text-slate-400">Anonymous peer</p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={onUncomfortableLeave}
                    title="End chat immediately without penalty"
                  >
                    I&apos;m uncomfortable
                  </Button>
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => setShowSkipConfirm(true)}
                  >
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
                <div className="mx-4 mt-3 p-3 rounded-control bg-indigo-50 dark:bg-indigo-950/50 border border-indigo-200 dark:border-indigo-800 flex items-center justify-between gap-3 text-xs">
                  <span className="text-slate-800 dark:text-slate-200">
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

              {/* Moderation Warning Banner */}
              {moderationWarning && (
                <div className="mx-4 mt-3">
                  <Toast
                    variant="warning"
                    title="Community safety notice"
                    message={
                      moderationWarning.infractionCount
                        ? `${moderationWarning.message} (Strike ${moderationWarning.infractionCount}/3)`
                        : moderationWarning.message
                    }
                  />
                </div>
              )}

              {/* Messages Thread */}
              <div className="flex-1 overflow-y-auto p-4 space-y-2">
                {/* Day Divider */}
                <div className="flex items-center justify-center my-2">
                  <span className="px-2.5 py-0.5 text-[11px] font-medium text-slate-500 dark:text-slate-400 bg-slate-100 dark:bg-slate-800 rounded-full">
                    Today
                  </span>
                </div>

                {messages.length === 0 && (
                  <p className="text-center text-xs text-slate-500 dark:text-slate-400 py-4">
                    Say hello or click Break the Ice to start the conversation.
                  </p>
                )}

                {messages.map((msg, idx) => {
                  const prev = messages[idx - 1];
                  const isGrouped =
                    prev &&
                    prev.isSelf === msg.isSelf &&
                    prev.senderPseudonym === msg.senderPseudonym &&
                    !msg.isSystem &&
                    !prev.isSystem &&
                    msg.timestamp - prev.timestamp < 60_000;

                  if (msg.isSystem) {
                    return (
                      <div key={msg.id} className="text-center py-1">
                        <span className="text-xs text-slate-500 dark:text-slate-400 bg-slate-100 dark:bg-slate-800/70 px-3 py-1 rounded-full">
                          {msg.text}
                        </span>
                      </div>
                    );
                  }

                  return (
                    <motion.div
                      key={msg.id}
                      initial={{ opacity: 0, y: 8, scale: 0.98 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      transition={{ type: 'spring', stiffness: 420, damping: 28 }}
                      className={`flex flex-col ${msg.isSelf ? 'items-end' : 'items-start'} ${
                        isGrouped ? 'mt-0.5' : 'mt-3'
                      }`}
                    >
                      {!isGrouped && (
                        <div className="flex items-center gap-1.5 mb-1 px-1 text-[11px] text-slate-500 dark:text-slate-400">
                          <span className="font-semibold text-slate-700 dark:text-slate-300">
                            {msg.isSelf ? 'You' : msg.senderPseudonym}
                          </span>
                          <span>
                            {new Date(msg.timestamp).toLocaleTimeString([], {
                              hour: '2-digit',
                              minute: '2-digit',
                            })}
                          </span>
                        </div>
                      )}

                      <div
                        className={`max-w-[80%] px-3.5 py-2 rounded-card text-sm leading-relaxed break-words ${
                          msg.isIcebreaker
                            ? 'bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-amber-950 dark:text-amber-100'
                            : msg.isSelf
                            ? 'bg-indigo-600 text-white'
                            : 'bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-slate-100 border border-slate-200 dark:border-slate-700'
                        }`}
                      >
                        <span>{msg.text}</span>
                        {msg.isIcebreaker && (
                          <button
                            type="button"
                            onClick={handleRandomIcebreaker}
                            className="block mt-1 text-xs font-semibold underline opacity-80 hover:opacity-100 cursor-pointer"
                          >
                            Skip this icebreaker
                          </button>
                        )}
                      </div>
                    </motion.div>
                  );
                })}

                {partnerTyping && (
                  <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 px-1 pt-2">
                    <span className="flex items-center gap-1" aria-hidden="true">
                      <span className="w-1.5 h-1.5 rounded-full bg-slate-400 animate-bounce [animation-delay:-0.3s]" />
                      <span className="w-1.5 h-1.5 rounded-full bg-slate-400 animate-bounce [animation-delay:-0.15s]" />
                      <span className="w-1.5 h-1.5 rounded-full bg-slate-400 animate-bounce" />
                    </span>
                    <span>{matchData.partnerPseudonym} is typing...</span>
                  </div>
                )}

                <div ref={messagesEndRef} />
              </div>

              {cooldownSeconds > 0 && (
                <div className="px-4 py-2 bg-red-50 dark:bg-red-950/50 border-t border-red-200 dark:border-red-800 text-xs text-red-700 dark:text-red-200 flex items-center justify-center gap-2">
                  <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Cooldown active: messaging paused for {cooldownSeconds}s.</span>
                </div>
              )}

              {showEmojiPicker && (
                <div className="px-4 py-2 bg-slate-50 dark:bg-slate-800/70 border-t border-slate-200 dark:border-slate-800 flex items-center gap-2 overflow-x-auto">
                  {EMOJI_LIST.map((emoji) => (
                    <button
                      key={emoji}
                      type="button"
                      onClick={() => {
                        setInputText((prev) => (prev + emoji).slice(0, 500));
                        setShowEmojiPicker(false);
                      }}
                      className="text-lg p-1 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-control cursor-pointer"
                    >
                      {emoji}
                    </button>
                  ))}
                </div>
              )}

              {/* Message Composer */}
              <div className="p-3 border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
                <div className="flex items-center gap-2">
                  <IconButton
                    label="Insert emoji"
                    onClick={() => setShowEmojiPicker(!showEmojiPicker)}
                  >
                    <Smile className="w-4 h-4" />
                  </IconButton>

                  <div className="relative flex-1">
                    <input
                      type="text"
                      aria-label="Message input"
                      placeholder={
                        cooldownSeconds > 0
                          ? `Cooldown active (${cooldownSeconds}s)...`
                          : 'Write a message...'
                      }
                      value={inputText}
                      disabled={cooldownSeconds > 0}
                      onChange={handleInputChange}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') handleSend();
                      }}
                      maxLength={500}
                      className="w-full px-3 py-2 pr-14 text-sm rounded-control bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-slate-100 placeholder-slate-400 disabled:opacity-50"
                    />
                    <span className="absolute right-3 top-2.5 text-[11px] text-slate-400 font-mono">
                      {inputText.length}/500
                    </span>
                  </div>

                  <IconButton
                    label="Send message"
                    variant="primary"
                    disabled={!inputText.trim() || cooldownSeconds > 0}
                    onClick={handleSend}
                  >
                    <Send className="w-4 h-4" />
                  </IconButton>
                </div>
              </div>
            </section>

            {/* Desktop Collapsible Side Panel */}
            {sideOpen && (
              <aside
                aria-label="Games and soundboard"
                className="hidden md:flex w-[360px] lg:w-[400px] flex-col h-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-card shadow-card overflow-hidden shrink-0"
              >
                {renderSideTray()}
              </aside>
            )}

            {/* Mobile Bottom Sheet */}
            {mobileSheetOpen && (
              <div className="md:hidden fixed inset-0 z-40 bg-slate-950/50 flex flex-col justify-end">
                <div className="bg-white dark:bg-slate-900 rounded-t-card border-t border-slate-200 dark:border-slate-800 h-[75vh] flex flex-col overflow-hidden">
                  <div className="px-4 py-2 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
                    <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                      Games & Soundboard
                    </span>
                    <IconButton label="Close tray" onClick={() => setMobileSheetOpen(false)}>
                      <X className="w-4 h-4" />
                    </IconButton>
                  </div>
                  <div className="flex-1 overflow-hidden">{renderSideTray()}</div>
                </div>
              </div>
            )}
          </>
        )}
      </main>

      {/* PRIVACY & RULES MODAL */}
      <Modal
        open={showPrivacyModal}
        onClose={() => setShowPrivacyModal(false)}
        title="Privacy & Community Rules"
      >
        <div className="space-y-3 text-xs text-slate-600 dark:text-slate-300">
          <div>
            <h3 className="font-semibold text-slate-900 dark:text-white mb-1">What we store</h3>
            <p>
              No accounts, no emails. We store only a random device ID cookie and a salted hash of your IP address in memory to enforce rate limits and bans.
            </p>
          </div>
          <div>
            <h3 className="font-semibold text-slate-900 dark:text-white mb-1">Reports & Transcripts</h3>
            <p>
              If you report a peer, the last 10 messages of the room are attached for moderator review and automatically purged after 7 days.
            </p>
          </div>
          <div>
            <h3 className="font-semibold text-slate-900 dark:text-white mb-1">Community Rules</h3>
            <ul className="list-disc pl-4 space-y-1">
              <li>Be kind and respectful to fellow students.</li>
              <li>Do not share or ask for personal info, gender, phone numbers, or social handles.</li>
              <li>Sexual, explicit, or harassing content results in immediate termination and bans.</li>
            </ul>
          </div>
        </div>
      </Modal>

      {/* COMMUNITY RULES MODAL */}
      <Modal
        open={showRulesModal}
        onClose={() => setShowRulesModal(false)}
        title="Campus Community Rules"
      >
        <ul className="text-xs text-slate-600 dark:text-slate-300 space-y-2 mb-5 list-disc pl-4">
          <li>Be kind and respectful to fellow students.</li>
          <li>Never share or ask for personal info, phone numbers, or social handles.</li>
          <li>No sexual, explicit, or harassing talk.</li>
          <li>Violations lead to immediate chat termination and account bans.</li>
        </ul>
        <div className="flex items-center justify-end gap-2">
          <Button variant="secondary" onClick={() => setShowRulesModal(false)}>
            Cancel
          </Button>
          <Button onClick={handleAcceptRules}>I Agree, Find a chat</Button>
        </div>
      </Modal>

      {/* NEXT / SKIP CONFIRMATION MODAL */}
      <Modal
        open={showSkipConfirm}
        onClose={() => setShowSkipConfirm(false)}
        title="Leave current chat?"
      >
        <p className="text-xs text-slate-600 dark:text-slate-300 mb-5">
          This will end your chat with {matchData?.partnerPseudonym} and find a new conversation.
        </p>
        <div className="flex items-center justify-end gap-2">
          <Button variant="secondary" onClick={() => setShowSkipConfirm(false)}>
            Stay
          </Button>
          <Button
            onClick={() => {
              setShowSkipConfirm(false);
              onSkipPartner();
            }}
          >
            Find next chat
          </Button>
        </div>
      </Modal>

      {/* REPORT & BLOCK MODAL */}
      <Modal
        open={showReportModal}
        onClose={() => setShowReportModal(false)}
        title="Report & Block"
      >
        <p className="text-xs text-slate-600 dark:text-slate-300 mb-4">
          This immediately ends the chat, attaches the last 10 messages for moderator review (auto-purged after 7 days), and ensures you are never paired again.
        </p>
        <label
          htmlFor="report-reason"
          className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
        >
          Reason
        </label>
        <select
          id="report-reason"
          value={reportReason}
          onChange={(e) => setReportReason(e.target.value)}
          className="w-full px-3 py-2 text-xs rounded-control bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-slate-100 mb-5"
        >
          <option value="Inappropriate behavior or harassment">
            Inappropriate behavior or harassment
          </option>
          <option value="Attempted contact detail / handle solicitation">
            Attempted contact / handle solicitation
          </option>
          <option value="Sexual or explicit content">Sexual or explicit content</option>
          <option value="Spam or advertising">Spam or advertising</option>
        </select>
        <div className="flex items-center justify-end gap-2">
          <Button variant="secondary" onClick={() => setShowReportModal(false)}>
            Cancel
          </Button>
          <Button
            variant="danger"
            onClick={() => {
              setShowReportModal(false);
              onReportAndBlock(reportReason);
            }}
          >
            Report & Block
          </Button>
        </div>
      </Modal>
    </div>
  );
};
