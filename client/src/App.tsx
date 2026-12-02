import React, { useState, useEffect, useRef, Suspense, lazy } from 'react';
import { MotionConfig } from 'framer-motion';
import { io, Socket } from 'socket.io-client';
import { LandingEntrance } from './components/LandingEntrance.js';
import { Lounge } from './components/Lounge.js';
import { ExtraGameView } from './components/games/ExtraGames.js';
import { useTheme } from './hooks/useTheme.js';
import { useReduceEffects } from './hooks/useReduceEffects.js';
import { useQuality } from './lib/quality.js';
import { useGlassSheen } from './hooks/useGlassSheen.js';
import { useConnectionSequence } from './hooks/useConnectionSequence.js';
import { AmbientBackground } from './background/AmbientBackground.js';
import { triggerEmojiBurst, extractWhitelistedEmojis } from './background/emojiRainEngine.js';
import { IdukkiMap2DFallback } from './three/IdukkiMap2DFallback.js';
import {
  UserSession,
  PresencePin,
  ChatMessage,
  ModerationWarning,
  QueueStatus,
  MatchData,
  Connect4State,
  DoodleState,
  GameChallenge,
  GameType
} from './types.js';
import { sounds } from './audio/soundEngine.js';

const LazyIdukkiMap = lazy(() => import('./three/IdukkiMap.js'));

const ENV_BACKEND_URL = import.meta.env.VITE_BACKEND_URL as string | undefined;
const BACKEND_URL = ENV_BACKEND_URL
  ? ENV_BACKEND_URL.replace(/\/+$/, '')
  : typeof window !== 'undefined' && window.location.port === '5173'
    ? 'http://localhost:4000'
    : (typeof window !== 'undefined' ? window.location.origin : '');

export default function App() {
  const { theme, toggleTheme } = useTheme();
  const { reduceEffects, toggleReduceEffects } = useReduceEffects();
  const { preference: qualityPreference, setPreference: setQualityPreference, config: qualityConfig } = useQuality();
  const effectiveReduceEffects = reduceEffects || !qualityConfig.enable3DGames;
  useGlassSheen(effectiveReduceEffects);
  const {
    phase: seqPhase,
    enterQueue: seqEnterQueue,
    cancelQueue: seqCancelQueue,
    startMatchSequence,
    skipToChat,
    endChat: seqEndChat,
  } = useConnectionSequence(reduceEffects);
  const socketRef = useRef<Socket | null>(null);
  const [socketId, setSocketId] = useState<string>('');
  const [isConnected, setIsConnected] = useState(true);

  // Auth & Session State
  const [session, setSession] = useState<UserSession | null>(null);
  const [turnstileSiteKey, setTurnstileSiteKey] = useState<string | null>(null);
  const [presencePins, setPresencePins] = useState<PresencePin[]>([]);

  useEffect(() => {
    const apiUrl = BACKEND_URL ? `${BACKEND_URL}/api/health` : '/api/health';
    fetch(apiUrl)
      .then((r) => r.json())
      .then((d) => {
        if (d?.turnstileSiteKey) setTurnstileSiteKey(d.turnstileSiteKey);
        if (Array.isArray(d?.pins)) setPresencePins(d.pins);
      })
      .catch(() => { });
  }, []);

  // Presence & Queue State
  const [inQueue, setInQueue] = useState(false);
  const [matchData, setMatchData] = useState<MatchData | null>(null);
  const [stats, setStats] = useState<QueueStatus>({
    onlineCount: 1,
    queueCount: 0,
    activeChatsCount: 0
  });

  // Chat State
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [partnerTyping, setPartnerTyping] = useState(false);
  const [moderationWarning, setModerationWarning] = useState<ModerationWarning | null>(null);
  const [cooldownSeconds, setCooldownSeconds] = useState(0);
  const [isMuted, setIsMuted] = useState(false);

  // Mini-Games State
  const [activeGame, setActiveGame] = useState<GameType>(null);
  const [connect4State, setConnect4State] = useState<Connect4State | null>(null);
  const [doodleState, setDoodleState] = useState<DoodleState | null>(null);
  const [moduleGameState, setModuleGameState] = useState<any>(null);
  const [gameError, setGameError] = useState<string | null>(null);
  const [incomingStroke, setIncomingStroke] = useState<any>(null);
  const [incomingClear, setIncomingClear] = useState(false);
  const [gameChallenge, setGameChallenge] = useState<GameChallenge | null>(null);
  const [activeSoundId, setActiveSoundId] = useState<string | null>(null);

  // Socket.IO lifecycle
  useEffect(() => {
    if (!session) return;

    const socket = io(BACKEND_URL, {
      withCredentials: true,
      auth: {
        sessionToken: session.sessionToken
      },
      transports: ['websocket', 'polling']
    });
    socketRef.current = socket;

    socket.on('connect_error', (err) => {
      if (err.message === 'AUTH_REQUIRED' || err.message === 'INVALID_SESSION' || err.message === 'BANNED') {
        setSession(null);
      }
    });

    socket.on('connect', () => {
      setIsConnected(true);
      setSocketId(socket.id || '');
      socket.emit('auth', {
        sessionToken: session.sessionToken,
        pseudonym: session.pseudonym,
        avatarColor: session.avatarColor,
        avatarEmoji: session.avatarEmoji
      });
    });

    socket.on('disconnect', () => {
      setIsConnected(false);
    });

    socket.on('auth-success', (payload: { socketId: string; stats: QueueStatus; pins?: PresencePin[] }) => {
      setSocketId(payload.socketId);
      setStats(payload.stats);
      if (Array.isArray(payload.pins)) setPresencePins(payload.pins);
    });

    socket.on('stats-update', (incomingStats: QueueStatus) => {
      setStats(incomingStats);
    });

    socket.on('presence-pins', (pins: PresencePin[]) => {
      if (Array.isArray(pins)) setPresencePins(pins);
    });

    socket.on('queue-joined', () => {
      setInQueue(true);
      setMatchData(null);
      seqEnterQueue();
    });

    socket.on('queue-left', () => {
      setInQueue(false);
      seqCancelQueue();
    });

    socket.on('matched', (data: MatchData) => {
      setInQueue(false);
      setMatchData(data);
      setMessages([]);
      setPartnerTyping(false);
      setModerationWarning(null);
      setActiveGame(null);
      setConnect4State(null);
      setDoodleState(null);
      setGameChallenge(null);
      startMatchSequence();
      triggerEmojiBurst('match');
      if (!reduceEffects) sounds.triggerHaptic([20, 40, 20]);
    });

    socket.on('message-sent', (msg: ChatMessage) => {
      setMessages((prev) => {
        // Replace optimistic sending message if matching text, otherwise append
        const idx = prev.findIndex((m) => m.isSelf && m.status === 'sending' && m.text === msg.text);
        if (idx !== -1) {
          const next = [...prev];
          next[idx] = { ...msg, status: 'delivered' };
          return next;
        }
        return [...prev, { ...msg, status: 'delivered' }];
      });
      const emojis = extractWhitelistedEmojis(msg.text);
      if (emojis.length > 0) triggerEmojiBurst('message', emojis);
    });

    socket.on('message_reaction', ({ messageId, emoji }: { messageId: string; emoji: string }) => {
      setMessages((prev) =>
        prev.map((m) => {
          if (m.id !== messageId) return m;
          const prevReactions = m.reactions || {};
          return {
            ...m,
            reactions: {
              ...prevReactions,
              [emoji]: (prevReactions[emoji] || 0) + 1,
            },
          };
        })
      );
    });

    socket.on('message-received', (msg: ChatMessage) => {
      setMessages((prev) => [...prev, msg]);
      sounds.playMessagePing();
      const emojis = extractWhitelistedEmojis(msg.text);
      triggerEmojiBurst('message', emojis.length > 0 ? emojis : undefined);
    });

    socket.on('partner-typing', ({ isTyping }: { isTyping: boolean }) => {
      setPartnerTyping(isTyping);
    });

    socket.on('moderation-warning', (warning: {
      message: string;
      category?: string;
      infractionCount?: number;
      cooldownSeconds?: number;
    }) => {
      sounds.playWarningBuzzer();
      setModerationWarning({
        ...warning,
        timestamp: Date.now()
      });

      if (warning.cooldownSeconds && warning.cooldownSeconds > 0) {
        setCooldownSeconds(warning.cooldownSeconds);
      }
    });

    socket.on('partner-disconnected', ({ reason }: { reason: string }) => {
      setMessages((prev) => [
        ...prev,
        {
          id: `sys_${Date.now()}`,
          senderPseudonym: 'System',
          senderColor: '#64748b',
          text: `Disconnected: ${reason}`,
          timestamp: Date.now(),
          isSystem: true
        }
      ]);
      setActiveGame(null);
      setGameChallenge(null);
    });

    socket.on('partner-left', ({ reason }: { reason: string }) => {
      triggerEmojiBurst('leave');
      setMessages((prev) => [
        ...prev,
        {
          id: `sys_${Date.now()}`,
          senderPseudonym: 'System',
          senderColor: '#64748b',
          text: `Chat ended: ${reason}`,
          timestamp: Date.now(),
          isSystem: true
        }
      ]);
      setActiveGame(null);
      setGameChallenge(null);
    });

    socket.on('chat-ended', () => {
      setMatchData(null);
      setInQueue(false);
      setActiveGame(null);
      setGameChallenge(null);
      seqEndChat();
    });

    socket.on('report-acknowledged', ({ message }: { message: string }) => {
      setMatchData(null);
      setInQueue(false);
      setActiveGame(null);
      setModerationWarning({
        message,
        timestamp: Date.now()
      });
    });

    socket.on('account-banned', ({ message }: { message: string }) => {
      setMatchData(null);
      setInQueue(false);
      setActiveGame(null);
      setSession(null);
      alert(message);
    });

    // --- GAME SOCKET EVENTS ---
    socket.on('game_challenged', (challenge: GameChallenge) => {
      setGameChallenge(challenge);
      sounds.playMessagePing();
    });

    socket.on('game_declined', () => {
      setGameChallenge(null);
      setMessages((prev) => [
        ...prev,
        {
          id: `sys_${Date.now()}`,
          senderPseudonym: 'System',
          senderColor: '#64748b',
          text: 'Game challenge declined.',
          timestamp: Date.now(),
          isSystem: true
        }
      ]);
    });

    socket.on('game_started', (payload: any) => {
      setGameChallenge(null);
      setActiveGame(payload.gameType);
      setGameError(null);

      if (payload.gameType === 'connect4') {
        setConnect4State(payload.connect4State);
      } else if (payload.gameType === 'doodle') {
        setDoodleState({
          role: payload.role,
          prompt: payload.prompt || '',
          maskedPrompt: payload.maskedPrompt,
          solved: false,
          scores: payload.scores || {}
        });
      }
    });

    socket.on('game_state_update', (payload: { gameType: GameType; state: any }) => {
      setActiveGame(payload.gameType);
      setModuleGameState(payload.state);
      setGameError(null);
    });

    socket.on('game_error', ({ message }: { message: string }) => {
      setGameError(message);
    });

    socket.on('connect4_update', (newC4State: Connect4State) => {
      setConnect4State(newC4State);
    });

    socket.on('sync_canvas_stroke', (strokeData: any) => {
      setIncomingStroke(strokeData);
    });

    socket.on('clear_canvas', () => {
      setIncomingClear(prev => !prev);
    });

    socket.on('doodle_solved', (result: any) => {
      setDoodleState(prev => prev ? {
        ...prev,
        solved: true,
        prompt: result.prompt,
        maskedPrompt: result.prompt,
        scores: result.scores
      } : null);

      setMessages(prev => [
        ...prev,
        {
          id: `doodle_win_${Date.now()}`,
          senderPseudonym: 'Quick Doodle',
          senderColor: '#10b981',
          text: `🎉 Solved! ${result.winnerPseudonym} correctly guessed "${result.prompt}"!`,
          timestamp: Date.now(),
          isSystem: true
        }
      ]);
      sounds.playMatchSuccess();
    });

    socket.on('soundboard_played', ({ soundId, senderPseudonym }: { soundId: string; senderPseudonym: string }) => {
      sounds.playSoundboard(soundId, true);
      setActiveSoundId(soundId);
      setTimeout(() => setActiveSoundId(null), 1200);
    });

    socket.on('game_ended', () => {
      setActiveGame(null);
      setConnect4State(null);
      setDoodleState(null);
      setModuleGameState(null);
      setGameError(null);
    });

    return () => {
      socket.disconnect();
    };
  }, [session]);

  // Cooldown countdown
  useEffect(() => {
    if (cooldownSeconds <= 0) return;
    const interval = setInterval(() => {
      setCooldownSeconds((prev) => Math.max(0, prev - 1));
    }, 1000);
    return () => clearInterval(interval);
  }, [cooldownSeconds]);

  // Escape to skip animation or skip partner
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (seqPhase === 'matched' || seqPhase === 'linking' || seqPhase === 'diving') {
          skipToChat();
        } else if (matchData) {
          handleSkipPartner();
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [matchData, seqPhase, skipToChat]);

  const handleJoinQueue = () => {
    if (!socketRef.current || inQueue || matchData) return;
    socketRef.current.emit('join-queue');
    setInQueue(true);
    seqEnterQueue();
  };

  const handleLeaveQueue = () => {
    if (!socketRef.current) return;
    socketRef.current.emit('leave-queue');
    setInQueue(false);
    seqCancelQueue();
  };

  const handleSendMessage = (text: string) => {
    if (!socketRef.current || !matchData || !session) return;
    const tempId = `temp_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    setMessages((prev) => [
      ...prev,
      {
        id: tempId,
        senderPseudonym: session.pseudonym,
        senderColor: session.avatarColor,
        senderEmoji: session.avatarEmoji,
        text,
        timestamp: Date.now(),
        isSelf: true,
        status: 'sending',
      },
    ]);
    socketRef.current.emit('message-send', { text }, (ack?: { ok: boolean; id?: string }) => {
      if (ack && !ack.ok) {
        // Remove failed optimistic message
        setMessages((prev) => prev.filter((m) => m.id !== tempId));
      } else if (ack?.ok && ack.id) {
        setMessages((prev) =>
          prev.map((m) => (m.id === tempId ? { ...m, id: ack.id!, status: 'delivered' } : m))
        );
      }
    });
  };

  const handleReactMessage = (messageId: string, emoji: string) => {
    if (!socketRef.current || !matchData) return;
    socketRef.current.emit('message_reaction', { messageId, emoji });
  };

  const handleSendTyping = (isTyping: boolean) => {
    if (!socketRef.current || !matchData) return;
    socketRef.current.emit('typing', { isTyping });
  };

  const handleSkipPartner = () => {
    if (!socketRef.current || !matchData) return;
    sounds.playSkipWhoosh();
    socketRef.current.emit('skip-partner');
    setMatchData(null);
    setInQueue(true);
  };

  const handleReportAndBlock = (reason: string) => {
    if (!socketRef.current || !matchData) return;
    socketRef.current.emit('report-block', { reason });
  };

  const handleUncomfortableLeave = () => {
    if (!socketRef.current || !matchData) return;
    socketRef.current.emit('uncomfortable_leave');
    setMatchData(null);
    setActiveGame(null);
  };

  const handleSendIcebreaker = (question: string) => {
    if (!socketRef.current || !matchData) return;
    socketRef.current.emit('send_icebreaker', { question });
  };

  const handleChallengeGame = (gameType: NonNullable<GameType>) => {
    if (!socketRef.current || !matchData) return;
    socketRef.current.emit('challenge_game', { gameType });
  };

  const handleAcceptGame = (gameType: NonNullable<GameType>) => {
    if (!socketRef.current || !matchData) return;
    socketRef.current.emit('accept_game', { gameType });
    setGameChallenge(null);
  };

  const handleGameAction = (payload: Record<string, unknown>) => {
    if (!socketRef.current || !matchData || !activeGame) return;
    socketRef.current.emit('game_action', { gameType: activeGame, payload });
  };

  const handleDeclineGame = () => {
    if (!socketRef.current || !matchData) return;
    socketRef.current.emit('decline_game');
    setGameChallenge(null);
  };

  const handleMakeConnect4Move = (col: number) => {
    if (!socketRef.current || !matchData) return;
    socketRef.current.emit('game_move', { col });
  };

  const handleSendDoodleStroke = (strokeData: any) => {
    if (!socketRef.current || !matchData) return;
    socketRef.current.emit('sync_canvas_stroke', strokeData);
  };

  const handleClearDoodleCanvas = () => {
    if (!socketRef.current || !matchData) return;
    socketRef.current.emit('clear_canvas');
  };

  const handleGuessDoodle = (guess: string) => {
    if (!socketRef.current || !matchData) return;
    socketRef.current.emit('guess_doodle', { guess });
  };

  const handleTriggerSoundboard = (soundId: string) => {
    if (!socketRef.current || !matchData) return;
    socketRef.current.emit('trigger_soundboard', { soundId });
  };

  const handleEndGame = () => {
    if (!socketRef.current || !matchData) return;
    socketRef.current.emit('end_game');
    setActiveGame(null);
  };

  const handleToggleMute = () => {
    const nextMuted = sounds.toggleMute();
    setIsMuted(nextMuted);
  };

  const renderMap = (currentPhase: typeof seqPhase) => (
    <Suspense
      fallback={
        <IdukkiMap2DFallback
          pins={presencePins}
          mySeed={session?.pinSeed}
          myEmoji={session?.avatarEmoji}
          partnerSeed={matchData?.partnerSeed}
          partnerEmoji={matchData?.partnerEmoji}
          phase={currentPhase}
        />
      }
    >
      <LazyIdukkiMap
        pins={presencePins}
        mySeed={session?.pinSeed}
        myEmoji={session?.avatarEmoji}
        partnerSeed={matchData?.partnerSeed}
        partnerEmoji={matchData?.partnerEmoji}
        phase={currentPhase}
        reduceEffects={reduceEffects}
      />
    </Suspense>
  );

  // 1. Entrance Landing Screen (3D/2D Idukki map hero + half-density emoji rain)
  if (!session) {
    return (
      <MotionConfig reducedMotion={reduceEffects ? 'always' : 'user'}>
        <AmbientBackground theme={theme} reduceEffects={reduceEffects} is3DMapActive />
        <LandingEntrance
          turnstileSiteKey={turnstileSiteKey}
          theme={theme}
          onToggleTheme={toggleTheme}
          onAuthenticated={(newSession) => setSession(newSession)}
          heroBackground={renderMap('idle')}
        />
      </MotionConfig>
    );
  }

  // 2. First-Connection Animation Overlay (queue / matched / linking / diving)
  const showConnectionOverlay =
    seqPhase === 'matched' || seqPhase === 'linking' || seqPhase === 'diving';

  if (showConnectionOverlay) {
    return (
      <MotionConfig reducedMotion={reduceEffects ? 'always' : 'user'}>
        <div className="relative w-screen h-screen overflow-hidden bg-slate-950">
          {renderMap(seqPhase)}
          <div className="fixed bottom-8 left-1/2 -translate-x-1/2 z-20 flex flex-col items-center gap-2">
            <div className="px-4 py-2 rounded-full bg-white/90 dark:bg-slate-900/90 border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-900 dark:text-white shadow-elevated">
              {seqPhase === 'matched' && `Matched with ${matchData?.partnerPseudonym}...`}
              {seqPhase === 'linking' && 'Connecting across Idukki...'}
              {seqPhase === 'diving' && 'Opening chat...'}
            </div>
            <button
              type="button"
              onClick={skipToChat}
              className="px-3 py-1 rounded-control bg-slate-900/75 text-white text-xs hover:bg-slate-900 cursor-pointer"
            >
              Skip (Esc)
            </button>
          </div>
        </div>
      </MotionConfig>
    );
  }

  // 3. Clean Messenger Lounge (Glass over AmbientBackground, Zero WebGL during active chat)
  return (
    <MotionConfig reducedMotion={effectiveReduceEffects ? 'always' : 'user'}>
      <AmbientBackground theme={theme} reduceEffects={effectiveReduceEffects || qualityConfig.resolved === 'off'} />
      <Lounge
        socketId={socketId}
        session={session}
        stats={stats}
        inQueue={inQueue}
        isConnected={isConnected}
        matchData={matchData}
        messages={messages}
        partnerTyping={partnerTyping}
        moderationWarning={moderationWarning}
        cooldownSeconds={cooldownSeconds}
        isMuted={isMuted}
        reduceEffects={effectiveReduceEffects}
        onToggleReduceEffects={toggleReduceEffects}
        qualityPreference={qualityPreference}
        onChangeQuality={setQualityPreference}
        theme={theme}
        activeGame={activeGame}
        connect4State={connect4State}
        doodleState={doodleState}
        incomingStroke={incomingStroke}
        incomingClear={incomingClear}
        gameChallenge={gameChallenge}
        activeSoundId={activeSoundId}
        onToggleTheme={toggleTheme}
        onToggleMute={handleToggleMute}
        onJoinQueue={handleJoinQueue}
        onLeaveQueue={handleLeaveQueue}
        onSendMessage={handleSendMessage}
        onReactMessage={handleReactMessage}
        onSendTyping={handleSendTyping}
        onSkipPartner={handleSkipPartner}
        onReportAndBlock={handleReportAndBlock}
        onUncomfortableLeave={handleUncomfortableLeave}
        onSendIcebreaker={handleSendIcebreaker}
        onChallengeGame={handleChallengeGame}
        onAcceptGame={handleAcceptGame}
        onDeclineGame={handleDeclineGame}
        onMakeConnect4Move={handleMakeConnect4Move}
        onSendDoodleStroke={handleSendDoodleStroke}
        onClearDoodleCanvas={handleClearDoodleCanvas}
        onGuessDoodle={handleGuessDoodle}
        onTriggerSoundboard={handleTriggerSoundboard}
        onEndGame={handleEndGame}
        customGameTray={
          activeGame && activeGame !== 'connect4' && activeGame !== 'doodle' ? (
            <ExtraGameView
              gameType={activeGame}
              state={moduleGameState}
              socketId={socketId}
              partnerPseudonym={matchData?.partnerPseudonym || 'Peer'}
              gameError={gameError}
              onAction={handleGameAction}
              onRematch={() => handleChallengeGame(activeGame)}
              onClose={handleEndGame}
            />
          ) : undefined
        }
      />
    </MotionConfig>
  );
}
