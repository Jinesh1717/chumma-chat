import { Connect4State, DoodleState } from '../types.js';

export interface Connect4CellView {
  row: number;
  col: number;
  owner: 0 | 1 | 2;
  isWinning: boolean;
}

export interface Connect4Adapted {
  cells: Connect4CellView[];
  isMyTurn: boolean;
  winnerType: 'me' | 'partner' | 'draw' | null;
  myPlayerNum: 1 | 2;
  isOver: boolean;
}

export function adaptConnect4State(state: Connect4State, socketId: string, myPlayerNum: 1 | 2 = 1): Connect4Adapted {
  const winSet = new Set(state.winningCells.map(([r, c]) => `${r}:${c}`));
  const cells: Connect4CellView[] = [];
  for (let r = 0; r < 6; r++) {
    for (let c = 0; c < 7; c++) {
      const raw = state.board[r]?.[c] ?? 0;
      const owner: 0 | 1 | 2 = raw === 1 ? 1 : raw === 2 ? 2 : 0;
      cells.push({
        row: r,
        col: c,
        owner,
        isWinning: winSet.has(`${r}:${c}`),
      });
    }
  }
  const winnerType: 'me' | 'partner' | 'draw' | null =
    state.winner === 'draw'
      ? 'draw'
      : state.winner === socketId
        ? 'me'
        : state.winner
          ? 'partner'
          : null;

  return {
    cells,
    isMyTurn: state.currentTurn === socketId && !state.winner,
    winnerType,
    myPlayerNum,
    isOver: Boolean(state.winner),
  };
}

export interface TicTacToeAdapted {
  board: Array<'X' | 'O' | null>;
  winningLine: number[];
  isMyTurn: boolean;
  winnerType: 'me' | 'partner' | 'draw' | null;
  mySymbol: 'X' | 'O';
}

export function adaptTicTacToeState(state: Record<string, unknown>, socketId: string): TicTacToeAdapted {
  const rawBoard = Array.isArray(state?.board) ? state.board : Array(9).fill(null);
  const board = rawBoard.slice(0, 9).map((cell) => (cell === 'X' || cell === 'O' ? cell : null));
  const winningLine = Array.isArray(state?.winningLine)
    ? (state.winningLine.filter((n) => typeof n === 'number') as number[])
    : [];
  const players = (state?.players as Record<string, 'X' | 'O'> | undefined) ?? {};
  const mySymbol = players[socketId] === 'O' ? 'O' : 'X';
  const winner = typeof state?.winner === 'string' ? state.winner : null;
  const winnerType: 'me' | 'partner' | 'draw' | null =
    winner === 'draw' ? 'draw' : winner === socketId ? 'me' : winner ? 'partner' : null;

  return {
    board,
    winningLine,
    isMyTurn: state?.currentTurn === socketId && !winner,
    winnerType,
    mySymbol,
  };
}

export interface RpsAdapted {
  myChoice: 'rock' | 'paper' | 'scissors' | null;
  partnerChoice: 'rock' | 'paper' | 'scissors' | null;
  myScore: number;
  partnerScore: number;
  round: number;
  phase: 'choosing' | 'reveal' | 'finished';
  winnerType: 'me' | 'partner' | 'draw' | null;
}

export function adaptRpsState(state: Record<string, unknown>, socketId: string): RpsAdapted {
  const choices = (state?.choices as Record<string, string | null> | undefined) ?? {};
  const scores = (state?.scores as Record<string, number> | undefined) ?? {};
  const partnerId = Object.keys(scores).find((id) => id !== socketId) ?? Object.keys(choices).find((id) => id !== socketId);

  const normalizeChoice = (v: unknown): 'rock' | 'paper' | 'scissors' | null =>
    v === 'rock' || v === 'paper' || v === 'scissors' ? v : null;

  const myChoice = normalizeChoice(choices[socketId]);
  const partnerChoice = partnerId ? normalizeChoice(choices[partnerId]) : null;
  const revealed = Boolean(state?.revealed || (myChoice && partnerChoice));
  const winner = typeof state?.winner === 'string' ? state.winner : null;

  return {
    myChoice,
    partnerChoice: revealed ? partnerChoice : null,
    myScore: scores[socketId] ?? 0,
    partnerScore: partnerId ? (scores[partnerId] ?? 0) : 0,
    round: typeof state?.round === 'number' ? state.round : 1,
    phase: winner ? 'finished' : revealed ? 'reveal' : 'choosing',
    winnerType: winner === 'draw' ? 'draw' : winner === socketId ? 'me' : winner ? 'partner' : null,
  };
}

export interface WyrAdapted {
  optionA: string;
  optionB: string;
  myPick: 'A' | 'B' | null;
  partnerPick: 'A' | 'B' | null;
  matched: boolean;
  matchStreak: number;
  round: number;
}

export function adaptWyrState(state: Record<string, unknown>, socketId: string): WyrAdapted {
  const picks = (state?.picks as Record<string, 'A' | 'B'> | undefined) ?? {};
  const partnerId = Object.keys(picks).find((id) => id !== socketId);
  const myPick = picks[socketId] ?? null;
  const partnerPick = partnerId ? picks[partnerId] ?? null : null;
  const bothPicked = Boolean(myPick && partnerPick);

  return {
    optionA: typeof state?.optionA === 'string' ? state.optionA : 'Option A',
    optionB: typeof state?.optionB === 'string' ? state.optionB : 'Option B',
    myPick,
    partnerPick: bothPicked ? partnerPick : null,
    matched: bothPicked && myPick === partnerPick,
    matchStreak: typeof state?.matchStreak === 'number' ? state.matchStreak : 0,
    round: typeof state?.round === 'number' ? state.round : 1,
  };
}

export interface EmojiCinemaAdapted {
  emojis: string[];
  solved: boolean;
  wrongCount: number;
  round: number;
  isHost: boolean;
}

export function adaptEmojiCinemaState(state: Record<string, unknown>, socketId: string): EmojiCinemaAdapted {
  const clue = typeof state?.emojis === 'string' ? state.emojis : typeof state?.clue === 'string' ? state.clue : '🎬🍿✨';
  const SegmenterCtor = (Intl as unknown as { Segmenter?: new () => { segment: (s: string) => Iterable<{ segment: string }> } }).Segmenter;
  const raw = SegmenterCtor
    ? Array.from(new SegmenterCtor().segment(clue), (s) => s.segment)
    : Array.from(clue).filter((c) => c !== '\uFE0F');
  const emojis = raw.filter((c) => c.trim().length > 0).slice(0, 6);
  return {
    emojis: emojis.length > 0 ? emojis : ['🎬', '🍿', '✨'],
    solved: Boolean(state?.solved),
    wrongCount: typeof state?.wrongCount === 'number' ? state.wrongCount : 0,
    round: typeof state?.round === 'number' ? state.round : 1,
    isHost: state?.hostId === socketId,
  };
}

export interface TriviaAdapted {
  options: string[];
  myAnswer: number | null;
  correctIndex: number | null;
  myScore: number;
  partnerScore: number;
  timeRatio: number;
  round: number;
}

export function adaptTriviaState(state: Record<string, unknown>, socketId: string): TriviaAdapted {
  const answers = (state?.answers as Record<string, number> | undefined) ?? {};
  const scores = (state?.scores as Record<string, number> | undefined) ?? {};
  const partnerId = Object.keys(scores).find((id) => id !== socketId);
  const options = Array.isArray(state?.options) ? state.options.map(String).slice(0, 4) : ['A', 'B', 'C', 'D'];
  const maxSec = typeof state?.durationSec === 'number' && state.durationSec > 0 ? state.durationSec : 15;
  const remSec = typeof state?.remainingSec === 'number' ? state.remainingSec : maxSec;

  return {
    options,
    myAnswer: typeof answers[socketId] === 'number' ? answers[socketId] : null,
    correctIndex: typeof state?.correctIndex === 'number' ? state.correctIndex : null,
    myScore: scores[socketId] ?? 0,
    partnerScore: partnerId ? (scores[partnerId] ?? 0) : 0,
    timeRatio: Math.max(0, Math.min(1, remSec / maxSec)),
    round: typeof state?.round === 'number' ? state.round : 1,
  };
}

export interface TypingRaceAdapted {
  myProgress: number;
  partnerProgress: number;
  winnerType: 'me' | 'partner' | null;
}

export function adaptTypingRaceState(state: Record<string, unknown>, socketId: string): TypingRaceAdapted {
  const progress = (state?.progress as Record<string, number> | undefined) ?? {};
  const partnerId = Object.keys(progress).find((id) => id !== socketId);
  const clampPct = (v: unknown) => Math.max(0, Math.min(1, typeof v === 'number' ? v / 100 : 0));
  const winner = typeof state?.winner === 'string' ? state.winner : null;

  return {
    myProgress: clampPct(progress[socketId]),
    partnerProgress: partnerId ? clampPct(progress[partnerId]) : 0,
    winnerType: winner === socketId ? 'me' : winner ? 'partner' : null,
  };
}

export interface TwoTruthsAdapted {
  statements: string[];
  lieIndex: number | null;
  guessedIndex: number | null;
  revealed: boolean;
}

export function adaptTwoTruthsState(state: Record<string, unknown>): TwoTruthsAdapted {
  const statements = Array.isArray(state?.statements) ? state.statements.map(String).slice(0, 3) : ['Statement 1', 'Statement 2', 'Statement 3'];
  return {
    statements,
    lieIndex: typeof state?.lieIndex === 'number' ? state.lieIndex : null,
    guessedIndex: typeof state?.guessedIndex === 'number' ? state.guessedIndex : null,
    revealed: Boolean(state?.revealed),
  };
}

export interface WordChainAdapted {
  words: string[];
  isMyTurn: boolean;
  fuseRatio: number;
}

export function adaptWordChainState(state: Record<string, unknown>, socketId: string): WordChainAdapted {
  const words = Array.isArray(state?.words) ? state.words.map(String).slice(-6) : [];
  const maxTurnSec = typeof state?.turnDurationSec === 'number' && state.turnDurationSec > 0 ? state.turnDurationSec : 15;
  const remSec = typeof state?.remainingSec === 'number' ? state.remainingSec : maxTurnSec;
  return {
    words,
    isMyTurn: state?.currentTurn === socketId,
    fuseRatio: Math.max(0, Math.min(1, remSec / maxTurnSec)),
  };
}

export interface DoodleAdapted {
  role: 'drawer' | 'guesser';
  tiles: string[];
  solved: boolean;
}

export function adaptDoodleState(state: DoodleState): DoodleAdapted {
  const source = state.role === 'drawer' ? state.prompt : state.maskedPrompt;
  const tiles = Array.from(source || 'CHUMMA')
    .filter((ch) => ch !== ' ')
    .slice(0, 10);
  return {
    role: state.role,
    tiles,
    solved: state.solved,
  };
}

export function computeCoinFlipWinner(seed: string, myId: string, partnerId: string): 'me' | 'partner' {
  let hash = 0;
  for (let i = 0; i < seed.length; i++) {
    hash = (hash * 31 + seed.charCodeAt(i)) >>> 0;
  }
  const sorted = [myId, partnerId].sort();
  const winnerId = sorted[hash % 2];
  return winnerId === myId ? 'me' : 'partner';
}
