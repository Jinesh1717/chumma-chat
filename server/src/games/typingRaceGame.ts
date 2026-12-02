import { IGameModule, GameModuleContext } from './types.js';
import { TYPING_SENTENCES } from './banks.js';

interface RacerProgress {
  progress: number; // 0..100
  wpm: number;
  accuracy: number;
  finishedAt: number | null;
}

export class TypingRaceGame implements IGameModule {
  public readonly type = 'typing-race' as const;
  private sentence = '';
  private startedAt = 0;
  private racers: Record<string, RacerProgress> = {};
  private winner: string | null = null;

  public start(ctx: GameModuleContext): void {
    this.sentence = TYPING_SENTENCES[Math.floor(Math.random() * TYPING_SENTENCES.length)];
    this.startedAt = Date.now();
    this.winner = null;
    this.racers = {
      [ctx.player1]: { progress: 0, wpm: 0, accuracy: 100, finishedAt: null },
      [ctx.player2]: { progress: 0, wpm: 0, accuracy: 100, finishedAt: null },
    };
    this.broadcast(ctx);
  }

  public handleMove(ctx: GameModuleContext, socketId: string, payload: unknown): void {
    if (this.winner) return;
    const typed = (payload as { typed?: string })?.typed;
    if (typeof typed !== 'string') return;

    const target = this.sentence;
    let correctChars = 0;
    const len = Math.min(typed.length, target.length);
    for (let i = 0; i < len; i++) {
      if (typed[i] === target[i]) correctChars++;
    }

    const accuracy = typed.length > 0 ? Math.round((correctChars / typed.length) * 100) : 100;
    const elapsedMin = Math.max(0.05, (Date.now() - this.startedAt) / 60_000);
    const wpm = Math.round(correctChars / 5 / elapsedMin);
    const progress = Math.min(100, Math.round((correctChars / target.length) * 100));

    const completed = typed === target;
    this.racers[socketId] = {
      progress: completed ? 100 : progress,
      wpm,
      accuracy,
      finishedAt: completed ? Date.now() : null,
    };

    if (completed && !this.winner) {
      this.winner = socketId;
    }

    this.broadcast(ctx);
  }

  private broadcast(ctx: GameModuleContext): void {
    ctx.emitToRoom('game_state_update', {
      gameType: this.type,
      state: this.getState(),
    });
  }

  public getState() {
    return {
      sentence: this.sentence,
      racers: this.racers,
      winner: this.winner,
    };
  }

  public end(_ctx: GameModuleContext): void {}
}
