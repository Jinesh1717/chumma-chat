import { IGameModule, GameModuleContext } from './types.js';
import { sanitizeText, moderateMessage } from '../moderation.js';

const STARTER_WORDS = ['campus', 'library', 'canteen', 'coffee', 'notebook', 'monsoon', 'cricket'];

export class WordChainGame implements IGameModule {
  public readonly type = 'word-chain' as const;
  private words: Array<{ word: string; by: string }> = [];
  private used = new Set<string>();
  private currentTurn = '';
  private turnEndsAt = 0;
  private turnDurationMs = 15_000;
  private winner: string | null = null;
  private endReason: string | null = null;
  private timer: NodeJS.Timeout | null = null;

  public start(ctx: GameModuleContext): void {
    const starter = STARTER_WORDS[Math.floor(Math.random() * STARTER_WORDS.length)];
    this.words = [{ word: starter, by: 'system' }];
    this.used = new Set([starter]);
    this.currentTurn = ctx.player1;
    this.winner = null;
    this.endReason = null;
    this.scheduleTurnTimer(ctx);
    this.broadcast(ctx);
  }

  private scheduleTurnTimer(ctx: GameModuleContext): void {
    if (this.timer) clearTimeout(this.timer);
    this.turnEndsAt = Date.now() + this.turnDurationMs;
    this.timer = setTimeout(() => {
      if (this.winner) return;
      this.winner = this.currentTurn === ctx.player1 ? ctx.player2 : ctx.player1;
      this.endReason = 'Time ran out!';
      this.broadcast(ctx);
    }, this.turnDurationMs);
  }

  public handleMove(ctx: GameModuleContext, socketId: string, payload: unknown): void {
    if (this.winner || socketId !== this.currentTurn) return;
    const rawWord = (payload as { word?: string })?.word;
    if (typeof rawWord !== 'string') return;

    const clean = sanitizeText(rawWord).toLowerCase().trim();
    // Light dictionary / character check: 2-24 letters, single word (English or Manglish)
    if (!/^[a-z]{2,24}$/.test(clean)) {
      ctx.emitToPlayer(socketId, 'game_error', {
        message: 'Enter a single word (2-24 letters, A-Z only).',
      });
      return;
    }

    const mod = moderateMessage(clean);
    if (!mod.allowed) {
      ctx.emitToPlayer(socketId, 'moderation-warning', {
        message: mod.reason || 'Word blocked by safety filter.',
        category: mod.category,
      });
      return;
    }

    const lastWord = this.words[this.words.length - 1].word;
    const requiredLetter = lastWord[lastWord.length - 1];
    if (clean[0] !== requiredLetter) {
      ctx.emitToPlayer(socketId, 'game_error', {
        message: `Word must start with "${requiredLetter.toUpperCase()}".`,
      });
      return;
    }

    if (this.used.has(clean)) {
      ctx.emitToPlayer(socketId, 'game_error', {
        message: `"${clean}" was already used!`,
      });
      return;
    }

    this.used.add(clean);
    this.words.push({ word: clean, by: socketId });
    this.currentTurn = socketId === ctx.player1 ? ctx.player2 : ctx.player1;
    this.scheduleTurnTimer(ctx);
    this.broadcast(ctx);
  }

  private broadcast(ctx: GameModuleContext): void {
    ctx.emitToRoom('game_state_update', {
      gameType: this.type,
      state: this.getState(),
    });
  }

  public getState() {
    const lastWord = this.words[this.words.length - 1]?.word || '';
    return {
      words: this.words.slice(-12),
      requiredLetter: lastWord ? lastWord[lastWord.length - 1] : '',
      currentTurn: this.currentTurn,
      turnEndsAt: this.turnEndsAt,
      winner: this.winner,
      endReason: this.endReason,
    };
  }

  public end(_ctx: GameModuleContext): void {
    if (this.timer) clearTimeout(this.timer);
    this.timer = null;
  }
}
