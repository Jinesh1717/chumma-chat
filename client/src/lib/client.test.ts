import assert from 'node:assert/strict';
import { buildQualityConfig, resolveQuality } from './quality.js';
import {
  adaptConnect4State,
  adaptDoodleState,
  adaptEmojiCinemaState,
  adaptRpsState,
  adaptTicTacToeState,
  adaptTriviaState,
  adaptTwoTruthsState,
  adaptTypingRaceState,
  adaptWordChainState,
  adaptWyrState,
  computeCoinFlipWinner,
} from '../games3d/adapters.js';

// 1. Quality manager tests
assert.equal(resolveQuality('high', { prefersReducedMotion: true, measuredFps: 20 }), 'high');
assert.equal(resolveQuality('off', {}), 'off');
assert.equal(resolveQuality('auto', { prefersReducedMotion: true }), 'low');
assert.equal(resolveQuality('auto', { measuredFps: 25 }), 'off');
assert.equal(resolveQuality('auto', { measuredFps: 40 }), 'low');
assert.equal(resolveQuality('auto', { measuredFps: 50 }), 'medium');
assert.equal(resolveQuality('auto', { measuredFps: 60, deviceMemoryGb: 2 }), 'medium');
assert.equal(resolveQuality('auto', { measuredFps: 60, deviceMemoryGb: 8, hardwareConcurrency: 8 }), 'high');

const lowCfg = buildQualityConfig('low');
assert.equal(lowCfg.glassBlurEnabled, false);
assert.equal(lowCfg.enable3DGames, false);
assert.equal(lowCfg.emojiDensityMultiplier, 0.4);

const offCfg = buildQualityConfig('off');
assert.equal(offCfg.enableAnimations, false);
assert.equal(offCfg.emojiDensityMultiplier, 0);

// 2. Game state adapters tests
const c4 = adaptConnect4State(
  {
    board: Array.from({ length: 6 }, () => Array(7).fill(0)),
    currentTurn: 'me',
    winner: null,
    winningCells: [[5, 0], [5, 1], [5, 2], [5, 3]],
  },
  'me'
);
assert.equal(c4.cells.length, 42);
assert.equal(c4.isMyTurn, true);
assert.equal(c4.cells.filter((c) => c.isWinning).length, 4);

const ttt = adaptTicTacToeState(
  {
    board: ['X', null, null, null, 'O', null, null, null, null],
    players: { me: 'X', partner: 'O' },
    currentTurn: 'me',
    winner: null,
    winningLine: [],
  },
  'me'
);
assert.equal(ttt.mySymbol, 'X');
assert.equal(ttt.isMyTurn, true);
assert.equal(ttt.board[4], 'O');

const rps = adaptRpsState(
  {
    choices: { me: 'rock', partner: 'scissors' },
    scores: { me: 2, partner: 1 },
    revealed: true,
    round: 3,
    winner: null,
  },
  'me'
);
assert.equal(rps.phase, 'reveal');
assert.equal(rps.myChoice, 'rock');
assert.equal(rps.partnerChoice, 'scissors');
assert.equal(rps.myScore, 2);

const wyr = adaptWyrState(
  {
    optionA: 'Chai',
    optionB: 'Coffee',
    picks: { me: 'A', partner: 'A' },
    matchStreak: 2,
    round: 3,
  },
  'me'
);
assert.equal(wyr.matched, true);
assert.equal(wyr.matchStreak, 2);

const cinema = adaptEmojiCinemaState({ emojis: '🌧️🚌🎓', solved: true, wrongCount: 1, round: 2, hostId: 'me' }, 'me');
assert.equal(cinema.emojis.length, 3);
assert.equal(cinema.solved, true);
assert.equal(cinema.isHost, true);

const trivia = adaptTriviaState(
  {
    options: ['One', 'Two', 'Three', 'Four'],
    answers: { me: 1 },
    scores: { me: 3, partner: 2 },
    durationSec: 15,
    remainingSec: 7.5,
    round: 2,
  },
  'me'
);
assert.equal(trivia.timeRatio, 0.5);
assert.equal(trivia.myAnswer, 1);

const race = adaptTypingRaceState({ progress: { me: 75, partner: 40 }, winner: null }, 'me');
assert.equal(race.myProgress, 0.75);
assert.equal(race.partnerProgress, 0.4);

const twoTruths = adaptTwoTruthsState({ statements: ['A', 'B', 'C'], lieIndex: 1, guessedIndex: 1, revealed: true });
assert.equal(twoTruths.revealed, true);
assert.equal(twoTruths.lieIndex, 1);

const wc = adaptWordChainState({ words: ['apple', 'elephant'], currentTurn: 'me', turnDurationSec: 15, remainingSec: 9 }, 'me');
assert.equal(wc.isMyTurn, true);
assert.equal(wc.fuseRatio, 0.6);

const doodle = adaptDoodleState({ role: 'guesser', prompt: 'HOSTEL', maskedPrompt: '_ _ _ _ _ _', solved: false, scores: {} });
assert.equal(doodle.tiles.length, 6);

const coinA = computeCoinFlipWinner('seed-42', 'p1', 'p2');
const coinB = computeCoinFlipWinner('seed-42', 'p1', 'p2');
assert.equal(coinA, coinB);

console.log('✅ All quality manager & 3D game state adapter unit tests passed!');
