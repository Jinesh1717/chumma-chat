import { IGameModule, GameModuleContext } from './types.js';
import { TRIVIA_BANK, TriviaQuestion } from './banks.js';

function pickRandom<T>(arr: T[], count: number): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy.slice(0, count);
}

export class TriviaGame implements IGameModule {
  public readonly type = 'trivia' as const;
  private questions: TriviaQuestion[] = [];
  private roundIndex = 0;
  private roundStartedAt = 0;
  private roundDurationMs = 15_000;
  private scores: Record<string, number> = {};
  private answers: Record<string, number | null> = {};
  private revealed = false;
  private finished = false;
  private timer: NodeJS.Timeout | null = null;

  public start(ctx: GameModuleContext): void {
    this.questions = pickRandom(TRIVIA_BANK, 7);
    this.roundIndex = 0;
    this.scores = { [ctx.player1]: 0, [ctx.player2]: 0 };
    this.finished = false;
    this.startRound(ctx);
  }

  private startRound(ctx: GameModuleContext): void {
    this.answers = { [ctx.player1]: null, [ctx.player2]: null };
    this.revealed = false;
    this.roundStartedAt = Date.now();
    this.broadcast(ctx);

    if (this.timer) clearTimeout(this.timer);
    this.timer = setTimeout(() => {
      this.revealAndAdvance(ctx);
    }, this.roundDurationMs);
  }

  private revealAndAdvance(ctx: GameModuleContext): void {
    if (this.revealed) return;
    this.revealed = true;
    this.broadcast(ctx);

    if (this.timer) clearTimeout(this.timer);
    this.timer = setTimeout(() => {
      if (this.roundIndex + 1 >= this.questions.length) {
        this.finished = true;
        this.broadcast(ctx);
      } else {
        this.roundIndex++;
        this.startRound(ctx);
      }
    }, 2200);
  }

  public handleMove(ctx: GameModuleContext, socketId: string, payload: unknown): void {
    if (this.finished || this.revealed) return;
    const optionIndex = (payload as { optionIndex?: number })?.optionIndex;
    if (typeof optionIndex !== 'number' || optionIndex < 0 || optionIndex > 3) return;
    if (this.answers[socketId] !== null) return;

    this.answers[socketId] = optionIndex;
    const q = this.questions[this.roundIndex];
    if (optionIndex === q.correctIndex) {
      const elapsedSec = (Date.now() - this.roundStartedAt) / 1000;
      const points = Math.max(30, Math.round(100 - elapsedSec * 4));
      this.scores[socketId] = (this.scores[socketId] || 0) + points;
    }

    if (this.answers[ctx.player1] !== null && this.answers[ctx.player2] !== null) {
      this.revealAndAdvance(ctx);
    } else {
      this.broadcast(ctx);
    }
  }

  private broadcast(ctx: GameModuleContext): void {
    ctx.emitToPlayer(ctx.player1, 'game_state_update', {
      gameType: this.type,
      state: this.getState(ctx.player1),
    });
    ctx.emitToPlayer(ctx.player2, 'game_state_update', {
      gameType: this.type,
      state: this.getState(ctx.player2),
    });
  }

  public getState(forSocketId?: string) {
    const q = this.questions[this.roundIndex];
    return {
      roundIndex: this.roundIndex,
      totalRounds: this.questions.length,
      category: q?.category,
      question: q?.question,
      options: q?.options,
      roundEndsAt: this.roundStartedAt + this.roundDurationMs,
      myAnswer: forSocketId ? this.answers[forSocketId] : null,
      revealed: this.revealed,
      correctIndex: this.revealed ? q?.correctIndex : null,
      scores: this.scores,
      finished: this.finished,
    };
  }

  public end(_ctx: GameModuleContext): void {
    if (this.timer) clearTimeout(this.timer);
    this.timer = null;
  }
}
