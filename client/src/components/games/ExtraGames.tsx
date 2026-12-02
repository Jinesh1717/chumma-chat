import React, { useState, useEffect } from 'react';
import confetti from 'canvas-confetti';
import { X, RotateCcw, Send, Clock, Trophy } from 'lucide-react';
import { Button, IconButton, Badge } from '../ui/index.js';
import { GameType } from '../../types.js';
import { useReduceEffects } from '../../hooks/useReduceEffects.js';
import { LazyGameStage } from '../../games3d/LazyGameStage.js';

interface ExtraGameProps {
  gameType: NonNullable<GameType>;
  state: any;
  socketId: string;
  partnerPseudonym: string;
  gameError: string | null;
  onAction: (payload: Record<string, unknown>) => void;
  onRematch: () => void;
  onClose: () => void;
}

function useCountdown(endsAt?: number) {
  const [left, setLeft] = useState(0);
  useEffect(() => {
    if (!endsAt) {
      setLeft(0);
      return;
    }
    const update = () => setLeft(Math.max(0, Math.ceil((endsAt - Date.now()) / 1000)));
    update();
    const id = setInterval(update, 250);
    return () => clearInterval(id);
  }, [endsAt]);
  return left;
}

const GameHeader: React.FC<{ title: string; subtitle?: string; onClose: () => void }> = ({
  title,
  subtitle,
  onClose,
}) => (
  <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-slate-800 mb-3">
    <div>
      <h3 className="font-semibold text-sm text-slate-900 dark:text-white">{title}</h3>
      {subtitle && <p className="text-xs text-slate-500 dark:text-slate-400">{subtitle}</p>}
    </div>
    <IconButton label="End game" onClick={onClose} className="border-0">
      <X className="w-4 h-4" />
    </IconButton>
  </div>
);

const GameFooter: React.FC<{ onRematch: () => void; onClose: () => void }> = ({
  onRematch,
  onClose,
}) => (
  <div className="mt-3 pt-3 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2">
    <Button variant="secondary" size="sm" onClick={onClose}>
      End game
    </Button>
    <Button size="sm" onClick={onRematch}>
      <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
      <span>Play again</span>
    </Button>
  </div>
);

export const ExtraGameView: React.FC<ExtraGameProps> = ({
  gameType,
  state,
  socketId,
  partnerPseudonym,
  gameError,
  onAction,
  onRematch,
  onClose,
}) => {
  const [textInput, setTextInput] = useState('');
  const [truth1, setTruth1] = useState('');
  const [truth2, setTruth2] = useState('');
  const [truth3, setTruth3] = useState('');
  const [lieIdx, setLieIdx] = useState(0);
  const { reduceEffects } = useReduceEffects();

  const timeLeft = useCountdown(state?.roundEndsAt || state?.turnEndsAt);

  // Fire confetti when a game concludes with a win or match completion
  const isFinished = Boolean(state?.finished || state?.winner);
  const iWon = state?.winner === socketId;
  useEffect(() => {
    if (iWon || state?.finished) {
      confetti({ particleCount: 70, spread: 60, origin: { y: 0.6 } });
    }
  }, [iWon, state?.finished]);

  if (!state) return null;

  const renderGameBody = () => {
    // 1. WOULD YOU RATHER
  if (gameType === 'wyr') {
    if (state.finished) {
      return (
        <div className="flex flex-col h-full">
          <GameHeader title="Would You Rather" subtitle="Results" onClose={onClose} />
          <div className="flex-1 flex flex-col items-center justify-center text-center space-y-3">
            <Trophy className="w-8 h-8 text-indigo-600 dark:text-indigo-400" />
            <p className="text-base font-semibold text-slate-900 dark:text-white">
              You matched on {state.matchCount} of {state.totalRounds}!
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {state.matchCount >= 4
                ? 'Great campus wavelength!'
                : 'Fun differences — plenty to chat about.'}
            </p>
          </div>
          <GameFooter onRematch={onRematch} onClose={onClose} />
        </div>
      );
    }

    const q = state.currentQuestion;
    return (
      <div className="flex flex-col h-full">
        <GameHeader
          title="Would You Rather"
          subtitle={`Question ${state.roundIndex + 1} of ${state.totalRounds}`}
          onClose={onClose}
        />
        <div className="flex-1 space-y-3">
          {(['A', 'B'] as const).map((opt) => {
            const text = opt === 'A' ? q?.optionA : q?.optionB;
            const picked = state.myChoice === opt;
            return (
              <button
                key={opt}
                type="button"
                disabled={Boolean(state.myChoice)}
                onClick={() => onAction({ choice: opt })}
                className={`w-full p-3.5 rounded-card border text-left text-xs font-medium transition-colors cursor-pointer ${
                  picked
                    ? 'bg-indigo-600 text-white border-indigo-600'
                    : 'bg-slate-50 dark:bg-slate-800/60 hover:bg-slate-100 dark:hover:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100'
                }`}
              >
                <span className="font-semibold mr-1.5">{opt}.</span>
                {text}
              </button>
            );
          })}
          <p className="text-xs text-slate-500 dark:text-slate-400 text-center pt-1">
            {state.revealed
              ? `Matched so far: ${state.matchCount}`
              : state.myChoice
              ? `Waiting for ${partnerPseudonym}...`
              : 'Pick an option privately'}
          </p>
        </div>
      </div>
    );
  }

  // 2. MALAYALAM CINEMA EMOJI GUESS
  if (gameType === 'emoji-cinema') {
    const myScore = state.scores?.[socketId] || 0;
    const partnerScore =
      Object.entries(state.scores || {}).find(([id]) => id !== socketId)?.[1] || 0;

    if (state.finished) {
      return (
        <div className="flex flex-col h-full">
          <GameHeader title="Malayalam Cinema Emoji" subtitle="Final Score" onClose={onClose} />
          <div className="flex-1 flex flex-col items-center justify-center text-center space-y-2">
            <Trophy className="w-8 h-8 text-indigo-600 dark:text-indigo-400" />
            <p className="text-base font-semibold">
              You: {myScore} pts • {partnerPseudonym}: {String(partnerScore)} pts
            </p>
          </div>
          <GameFooter onRematch={onRematch} onClose={onClose} />
        </div>
      );
    }

    return (
      <div className="flex flex-col h-full">
        <GameHeader
          title="Malayalam Cinema Emoji"
          subtitle={`Round ${state.roundIndex + 1} of ${state.totalRounds}`}
          onClose={onClose}
        />
        <div className="flex items-center justify-between text-xs mb-3">
          <Badge variant="accent">You: {myScore}</Badge>
          <Badge variant="warning">
            <Clock className="w-3 h-3" /> {timeLeft}s
          </Badge>
          <Badge variant="neutral">
            {partnerPseudonym}: {String(partnerScore)}
          </Badge>
        </div>
        <div className="flex-1 flex flex-col items-center justify-center text-center bg-slate-50 dark:bg-slate-800/60 rounded-card border border-slate-200 dark:border-slate-700 p-4 mb-3">
          <div className="text-4xl mb-2" aria-label="Emoji clue">
            {state.emojis}
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400">{state.hint}</p>
          {state.revealedAnswer && (
            <Badge variant="success" className="mt-3">
              Answer: {state.revealedAnswer}
            </Badge>
          )}
        </div>
        {!state.revealedAnswer && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!textInput.trim()) return;
              onAction({ guess: textInput.trim() });
              setTextInput('');
            }}
            className="flex gap-2"
          >
            <input
              type="text"
              value={textInput}
              onChange={(e) => setTextInput(e.target.value)}
              placeholder="Movie name (English/Manglish)..."
              className="flex-1 px-3 py-2 text-xs rounded-control bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700"
            />
            <Button type="submit" size="sm">
              <Send className="w-3.5 h-3.5" />
            </Button>
          </form>
        )}
      </div>
    );
  }

  // 3. TRIVIA DUEL
  if (gameType === 'trivia') {
    const myScore = state.scores?.[socketId] || 0;
    const partnerScore =
      Object.entries(state.scores || {}).find(([id]) => id !== socketId)?.[1] || 0;

    if (state.finished) {
      return (
        <div className="flex flex-col h-full">
          <GameHeader title="Trivia Duel" subtitle="Final Score" onClose={onClose} />
          <div className="flex-1 flex flex-col items-center justify-center text-center space-y-2">
            <Trophy className="w-8 h-8 text-indigo-600 dark:text-indigo-400" />
            <p className="text-base font-semibold">
              You: {myScore} pts • {partnerPseudonym}: {String(partnerScore)} pts
            </p>
          </div>
          <GameFooter onRematch={onRematch} onClose={onClose} />
        </div>
      );
    }

    return (
      <div className="flex flex-col h-full">
        <GameHeader
          title="Trivia Duel"
          subtitle={`Q${state.roundIndex + 1}/${state.totalRounds} • ${state.category || ''}`}
          onClose={onClose}
        />
        <div className="flex items-center justify-between text-xs mb-3">
          <Badge variant="accent">You: {myScore}</Badge>
          <Badge variant="warning">
            <Clock className="w-3 h-3" /> {timeLeft}s
          </Badge>
          <Badge variant="neutral">
            {partnerPseudonym}: {String(partnerScore)}
          </Badge>
        </div>
        <p className="text-xs font-semibold text-slate-900 dark:text-white mb-3">
          {state.question}
        </p>
        <div className="flex-1 space-y-2">
          {(state.options || []).map((opt: string, idx: number) => {
            const isCorrect = state.revealed && state.correctIndex === idx;
            const isMine = state.myAnswer === idx;
            return (
              <button
                key={idx}
                type="button"
                disabled={state.myAnswer !== null || state.revealed}
                onClick={() => onAction({ optionIndex: idx })}
                className={`w-full px-3 py-2 rounded-control border text-left text-xs transition-colors cursor-pointer ${
                  isCorrect
                    ? 'bg-emerald-600 text-white border-emerald-600'
                    : isMine
                    ? 'bg-indigo-600 text-white border-indigo-600'
                    : 'bg-slate-50 dark:bg-slate-800/60 hover:bg-slate-100 dark:hover:bg-slate-800 border-slate-200 dark:border-slate-700'
                }`}
              >
                {opt}
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  // 4. TYPING RACE
  if (gameType === 'typing-race') {
    const me = state.racers?.[socketId] || { progress: 0, wpm: 0, accuracy: 100 };
    const partner = Object.entries(state.racers || {}).find(([id]) => id !== socketId)?.[1] as any;
    return (
      <div className="flex flex-col h-full">
        <GameHeader title="Typing Race" subtitle="Type the sentence exactly" onClose={onClose} />
        <div className="space-y-2 mb-3 text-xs">
          <div>
            <div className="flex justify-between mb-1">
              <span>You ({me.wpm} WPM • {me.accuracy}%)</span>
              <span>{me.progress}%</span>
            </div>
            <div className="h-2 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
              <div className="h-full bg-indigo-600 transition-all" style={{ width: `${me.progress}%` }} />
            </div>
          </div>
          <div>
            <div className="flex justify-between mb-1">
              <span>{partnerPseudonym} ({partner?.wpm || 0} WPM)</span>
              <span>{partner?.progress || 0}%</span>
            </div>
            <div className="h-2 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
              <div className="h-full bg-amber-500 transition-all" style={{ width: `${partner?.progress || 0}%` }} />
            </div>
          </div>
        </div>
        <div className="p-3 rounded-control bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 text-xs font-mono leading-relaxed mb-3 select-text">
          {state.sentence}
        </div>
        {state.winner ? (
          <div className="mt-auto">
            <Badge variant={state.winner === socketId ? 'success' : 'neutral'} className="mb-2">
              {state.winner === socketId ? 'You finished first!' : `${partnerPseudonym} finished first`}
            </Badge>
            <GameFooter onRematch={onRematch} onClose={onClose} />
          </div>
        ) : (
          <textarea
            rows={3}
            value={textInput}
            onChange={(e) => {
              setTextInput(e.target.value);
              onAction({ typed: e.target.value });
            }}
            placeholder="Start typing here..."
            className="w-full p-2.5 text-xs font-mono rounded-control bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700"
          />
        )}
      </div>
    );
  }

  // 5. TWO TRUTHS AND A LIE
  if (gameType === 'two-truths') {
    const myScore = state.scores?.[socketId] || 0;
    const partnerScore =
      Object.entries(state.scores || {}).find(([id]) => id !== socketId)?.[1] || 0;

    if (state.finished) {
      return (
        <div className="flex flex-col h-full">
          <GameHeader title="Two Truths & a Lie" subtitle="Final Score" onClose={onClose} />
          <div className="flex-1 flex flex-col items-center justify-center text-center space-y-2">
            <Trophy className="w-8 h-8 text-indigo-600 dark:text-indigo-400" />
            <p className="text-base font-semibold">
              You: {myScore} • {partnerPseudonym}: {String(partnerScore)}
            </p>
          </div>
          <GameFooter onRematch={onRematch} onClose={onClose} />
        </div>
      );
    }

    return (
      <div className="flex flex-col h-full">
        <GameHeader
          title="Two Truths & a Lie"
          subtitle={`Round ${state.round} of ${state.totalRounds}`}
          onClose={onClose}
        />
        {state.statements.length === 0 ? (
          state.role === 'author' ? (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!truth1.trim() || !truth2.trim() || !truth3.trim()) return;
                onAction({ statements: [truth1, truth2, truth3], lieIndex: lieIdx });
                setTruth1('');
                setTruth2('');
                setTruth3('');
              }}
              className="space-y-2 text-xs"
            >
              <p className="text-slate-600 dark:text-slate-300">
                Enter 3 statements and mark which one is the lie:
              </p>
              {[
                { val: truth1, set: setTruth1, idx: 0 },
                { val: truth2, set: setTruth2, idx: 1 },
                { val: truth3, set: setTruth3, idx: 2 },
              ].map((item) => (
                <div key={item.idx} className="flex items-center gap-2">
                  <input
                    type="radio"
                    name="lieIdx"
                    checked={lieIdx === item.idx}
                    onChange={() => setLieIdx(item.idx)}
                    aria-label={`Mark statement ${item.idx + 1} as lie`}
                  />
                  <input
                    type="text"
                    required
                    maxLength={140}
                    value={item.val}
                    onChange={(e) => item.set(e.target.value)}
                    placeholder={`Statement ${item.idx + 1}`}
                    className="flex-1 px-2.5 py-1.5 rounded-control bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700"
                  />
                </div>
              ))}
              <Button type="submit" size="sm" className="w-full">
                Submit statements
              </Button>
            </form>
          ) : (
            <p className="text-xs text-slate-500 dark:text-slate-400 text-center my-auto">
              Waiting for {partnerPseudonym} to write 3 statements...
            </p>
          )
        ) : (
          <div className="space-y-2 text-xs">
            <p className="font-medium">
              {state.role === 'guesser' ? 'Spot the lie:' : `${partnerPseudonym} is guessing:`}
            </p>
            {state.statements.map((stmt: string, idx: number) => {
              const isLie = state.guessedIndex !== null && state.lieIndex === idx;
              const isGuessed = state.guessedIndex === idx;
              return (
                <button
                  key={idx}
                  type="button"
                  disabled={state.role !== 'guesser' || state.guessedIndex !== null}
                  onClick={() => onAction({ guessIndex: idx })}
                  className={`w-full p-2.5 rounded-control border text-left cursor-pointer ${
                    isLie
                      ? 'bg-emerald-600 text-white border-emerald-600'
                      : isGuessed
                      ? 'bg-red-600 text-white border-red-600'
                      : 'bg-slate-50 dark:bg-slate-800/60 border-slate-200 dark:border-slate-700'
                  }`}
                >
                  {stmt}
                </button>
              );
            })}
            {state.guessedIndex !== null && !state.finished && (
              <Button size="sm" className="w-full mt-2" onClick={() => onAction({ nextRound: true })}>
                Swap roles (Round 2)
              </Button>
            )}
          </div>
        )}
      </div>
    );
  }

  // 6. WORD CHAIN
  if (gameType === 'word-chain') {
    const isMyTurn = state.currentTurn === socketId;
    return (
      <div className="flex flex-col h-full">
        <GameHeader title="Word Chain" subtitle="English or Manglish words" onClose={onClose} />
        <div className="flex items-center justify-between text-xs mb-2">
          <Badge variant={isMyTurn ? 'accent' : 'neutral'}>
            {state.winner
              ? state.winner === socketId
                ? 'You won!'
                : `${partnerPseudonym} won`
              : isMyTurn
              ? `Your turn (start with "${state.requiredLetter?.toUpperCase()}")`
              : `${partnerPseudonym}'s turn`}
          </Badge>
          {!state.winner && (
            <Badge variant="warning">
              <Clock className="w-3 h-3" /> {timeLeft}s
            </Badge>
          )}
        </div>
        {gameError && <p className="text-xs text-red-600 dark:text-red-400 mb-2">{gameError}</p>}
        <div className="flex-1 overflow-y-auto flex flex-wrap gap-1.5 content-start p-2.5 rounded-control bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 mb-3">
          {(state.words || []).map((w: { word: string; by: string }, i: number) => (
            <Badge key={i} variant={w.by === socketId ? 'accent' : 'neutral'}>
              {w.word}
            </Badge>
          ))}
        </div>
        {state.winner ? (
          <GameFooter onRematch={onRematch} onClose={onClose} />
        ) : (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!textInput.trim()) return;
              onAction({ word: textInput.trim() });
              setTextInput('');
            }}
            className="flex gap-2"
          >
            <input
              type="text"
              disabled={!isMyTurn}
              value={textInput}
              onChange={(e) => setTextInput(e.target.value)}
              placeholder={`Word starting with ${state.requiredLetter?.toUpperCase()}...`}
              className="flex-1 px-3 py-2 text-xs rounded-control bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 disabled:opacity-50"
            />
            <Button type="submit" size="sm" disabled={!isMyTurn}>
              <Send className="w-3.5 h-3.5" />
            </Button>
          </form>
        )}
      </div>
    );
  }

  // 7. TIC-TAC-TOE
  if (gameType === 'tictactoe') {
    const isMyTurn = state.currentTurn === socketId;
    return (
      <div className="flex flex-col h-full">
        <GameHeader title="Tic-Tac-Toe" subtitle="Classic 3×3" onClose={onClose} />
        <div className="mb-3 text-xs font-semibold text-center">
          {state.winner
            ? state.winner === 'draw'
              ? 'Draw!'
              : state.winner === socketId
              ? 'You won!'
              : `${partnerPseudonym} won`
            : isMyTurn
            ? 'Your turn'
            : `${partnerPseudonym}'s turn`}
        </div>
        <div className="grid grid-cols-3 gap-2 w-48 mx-auto my-auto">
          {(state.board || []).map((cell: string | null, idx: number) => (
            <button
              key={idx}
              type="button"
              disabled={!isMyTurn || Boolean(cell) || Boolean(state.winner)}
              onClick={() => onAction({ index: idx })}
              className={`aspect-square rounded-control border text-xl font-semibold flex items-center justify-center cursor-pointer ${
                (state.winLine || []).includes(idx)
                  ? 'bg-emerald-50 dark:bg-emerald-950/60 border-emerald-500 text-emerald-700 dark:text-emerald-300'
                  : 'bg-slate-50 dark:bg-slate-800/60 border-slate-200 dark:border-slate-700'
              }`}
            >
              {cell}
            </button>
          ))}
        </div>
        {state.winner && <GameFooter onRematch={onRematch} onClose={onClose} />}
      </div>
    );
  }

  // 8. ROCK PAPER SCISSORS (best of 5)
  if (gameType === 'rps') {
    const myScore = state.scores?.[socketId] || 0;
    const partnerScore =
      Object.entries(state.scores || {}).find(([id]) => id !== socketId)?.[1] || 0;
    return (
      <div className="flex flex-col h-full">
        <GameHeader
          title="Rock-Paper-Scissors"
          subtitle={`Best of 5 • Round ${state.round}`}
          onClose={onClose}
        />
        <div className="flex justify-between text-xs mb-4">
          <Badge variant="accent">You: {myScore}</Badge>
          <Badge variant="neutral">
            {partnerPseudonym}: {String(partnerScore)}
          </Badge>
        </div>
        {state.lastRoundResult && (
          <p className="text-xs text-center text-slate-600 dark:text-slate-300 mb-3">
            Last round: {state.lastRoundResult.p1Choice} vs {state.lastRoundResult.p2Choice}
          </p>
        )}
        <div className="grid grid-cols-3 gap-2 my-auto">
          {(['rock', 'paper', 'scissors'] as const).map((c) => (
            <button
              key={c}
              type="button"
              disabled={Boolean(state.myChoice) || Boolean(state.winner)}
              onClick={() => onAction({ choice: c })}
              className={`p-3 rounded-card border text-center cursor-pointer ${
                state.myChoice === c
                  ? 'bg-indigo-600 text-white border-indigo-600'
                  : 'bg-slate-50 dark:bg-slate-800/60 border-slate-200 dark:border-slate-700'
              }`}
            >
              <div className="text-2xl mb-1">
                {c === 'rock' ? '🪨' : c === 'paper' ? '📄' : '✂️'}
              </div>
              <div className="text-xs font-semibold capitalize">{c}</div>
            </button>
          ))}
        </div>
        {state.winner && (
          <>
            <p className="text-xs font-semibold text-center mt-2">
              {state.winner === 'draw'
                ? 'Series draw!'
                : state.winner === socketId
                ? 'You won the series!'
                : `${partnerPseudonym} won the series`}
            </p>
            <GameFooter onRematch={onRematch} onClose={onClose} />
          </>
        )}
      </div>
    );
  }

    return null;
  };

  return (
    <div className="flex flex-col h-full gap-2.5 overflow-y-auto">
      <LazyGameStage
        gameType={gameType}
        state={state}
        socketId={socketId}
        reduceEffects={reduceEffects}
        confettiActive={Boolean(iWon || state?.finished)}
        heightClassName="h-40 sm:h-44 shrink-0"
        onAction={onAction}
      />
      <div className="flex-1 min-h-0 flex flex-col">
        {renderGameBody()}
      </div>
    </div>
  );
};
