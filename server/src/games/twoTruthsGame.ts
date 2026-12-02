import { IGameModule, GameModuleContext } from './types.js';
import { sanitizeText, moderateMessage } from '../moderation.js';

export class TwoTruthsGame implements IGameModule {
  public readonly type = 'two-truths' as const;
  private authorSocketId = '';
  private guesserSocketId = '';
  private round = 1;
  private statements: string[] = [];
  private lieIndex = -1;
  private guessedIndex: number | null = null;
  private scores: Record<string, number> = {};
  private finished = false;
  private error: string | null = null;

  public start(ctx: GameModuleContext): void {
    this.authorSocketId = ctx.player1;
    this.guesserSocketId = ctx.player2;
    this.round = 1;
    this.statements = [];
    this.lieIndex = -1;
    this.guessedIndex = null;
    this.scores = { [ctx.player1]: 0, [ctx.player2]: 0 };
    this.finished = false;
    this.error = null;
    this.broadcast(ctx);
  }

  public handleMove(ctx: GameModuleContext, socketId: string, payload: unknown): void {
    if (this.finished) return;
    const p = payload as { statements?: string[]; lieIndex?: number; guessIndex?: number; nextRound?: boolean };

    // Author submits 3 statements + lieIndex
    if (socketId === this.authorSocketId && this.statements.length === 0 && Array.isArray(p.statements)) {
      if (p.statements.length !== 3 || typeof p.lieIndex !== 'number' || p.lieIndex < 0 || p.lieIndex > 2) {
        return;
      }

      const cleaned: string[] = [];
      for (const s of p.statements) {
        const clean = sanitizeText(String(s || '')).slice(0, 140);
        const mod = moderateMessage(clean);
        if (!clean || !mod.allowed) {
          ctx.emitToPlayer(socketId, 'moderation-warning', {
            message: mod.reason || 'One of your statements violated community guidelines.',
            category: mod.category,
          });
          return;
        }
        cleaned.push(clean);
      }

      this.statements = cleaned;
      this.lieIndex = p.lieIndex;
      this.error = null;
      this.broadcast(ctx);
      return;
    }

    // Guesser picks which statement is the lie
    if (socketId === this.guesserSocketId && this.statements.length === 3 && this.guessedIndex === null) {
      if (typeof p.guessIndex !== 'number' || p.guessIndex < 0 || p.guessIndex > 2) return;
      this.guessedIndex = p.guessIndex;
      if (p.guessIndex === this.lieIndex) {
        this.scores[this.guesserSocketId] = (this.scores[this.guesserSocketId] || 0) + 1;
      } else {
        this.scores[this.authorSocketId] = (this.scores[this.authorSocketId] || 0) + 1;
      }

      if (this.round >= 2) {
        this.finished = true;
      }
      this.broadcast(ctx);
      return;
    }

    // Advance to round 2 (swap roles)
    if (p.nextRound && this.guessedIndex !== null && !this.finished && this.round === 1) {
      this.round = 2;
      const prevAuthor = this.authorSocketId;
      this.authorSocketId = this.guesserSocketId;
      this.guesserSocketId = prevAuthor;
      this.statements = [];
      this.lieIndex = -1;
      this.guessedIndex = null;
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
    const revealed = this.guessedIndex !== null;
    const isAuthor = forSocketId === this.authorSocketId;
    return {
      round: this.round,
      totalRounds: 2,
      role: isAuthor ? 'author' : 'guesser',
      statements: this.statements,
      lieIndex: revealed || isAuthor ? this.lieIndex : null,
      guessedIndex: this.guessedIndex,
      scores: this.scores,
      finished: this.finished,
      error: this.error,
    };
  }

  public end(_ctx: GameModuleContext): void {}
}
