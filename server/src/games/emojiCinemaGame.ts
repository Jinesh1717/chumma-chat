import { IGameModule, GameModuleContext } from './types.js';
import { EMOJI_CINEMA_BANK, EmojiCinemaItem } from './banks.js';
import { canonical } from '../moderation/canonical.js';

function pickRandom<T>(arr: T[], count: number): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy.slice(0, count);
}

function canonicalPhrase(text: string): string {
  return text
    .toLowerCase()
    .split(/\s+/)
    .map((w) => canonical(w))
    .filter(Boolean)
    .join('');
}

export class EmojiCinemaGame implements IGameModule {
  public readonly type = 'emoji-cinema' as const;
  private items: EmojiCinemaItem[] = [];
  private roundIndex = 0;
  private roundStartedAt = 0;
  private roundDurationMs = 20_000;
  private scores: Record<string, number> = {};
  private roundWinner: string | null = null;
  private revealedAnswer: string | null = null;
  private finished = false;
  private timer: NodeJS.Timeout | null = null;

  public start(ctx: GameModuleContext): void {
    this.items = pickRandom(EMOJI_CINEMA_BANK, 5);
    this.roundIndex = 0;
    this.scores = { [ctx.player1]: 0, [ctx.player2]: 0 };
    this.finished = false;
    this.startRound(ctx);
  }

  private startRound(ctx: GameModuleContext): void {
    this.roundWinner = null;
    this.revealedAnswer = null;
    this.roundStartedAt = Date.now();
    this.broadcast(ctx);

    if (this.timer) clearTimeout(this.timer);
    this.timer = setTimeout(() => {
      this.revealedAnswer = this.items[this.roundIndex].displayTitle;
      this.broadcast(ctx);
      this.advanceAfterDelay(ctx);
    }, this.roundDurationMs);
  }

  private advanceAfterDelay(ctx: GameModuleContext): void {
    if (this.timer) clearTimeout(this.timer);
    this.timer = setTimeout(() => {
      if (this.roundIndex + 1 >= this.items.length) {
        this.finished = true;
        this.broadcast(ctx);
      } else {
        this.roundIndex++;
        this.startRound(ctx);
      }
    }, 2200);
  }

  public handleMove(ctx: GameModuleContext, socketId: string, payload: unknown): void {
    if (this.finished || this.revealedAnswer) return;
    const guess = (payload as { guess?: string })?.guess;
    if (typeof guess !== 'string' || !guess.trim()) return;

    const item = this.items[this.roundIndex];
    const guessCanon = canonicalPhrase(guess);
    const guessRaw = guess.trim().toLowerCase();

    const isCorrect = item.accepted.some((ans) => {
      const ansRaw = ans.toLowerCase();
      return ansRaw === guessRaw || canonicalPhrase(ans) === guessCanon;
    });

    if (isCorrect) {
      if (this.timer) clearTimeout(this.timer);
      const elapsedSec = (Date.now() - this.roundStartedAt) / 1000;
      const speedBonus = Math.max(20, Math.round(100 - elapsedSec * 4));
      this.scores[socketId] = (this.scores[socketId] || 0) + speedBonus;
      this.roundWinner = socketId;
      this.revealedAnswer = item.displayTitle;
      this.broadcast(ctx);
      this.advanceAfterDelay(ctx);
    }
  }

  private broadcast(ctx: GameModuleContext): void {
    ctx.emitToRoom('game_state_update', {
      gameType: this.type,
      state: this.getState(),
    });
  }

  public getState() {
    const item = this.items[this.roundIndex];
    return {
      roundIndex: this.roundIndex,
      totalRounds: this.items.length,
      emojis: item?.emojis || '',
      hint: item?.hint || '',
      roundEndsAt: this.roundStartedAt + this.roundDurationMs,
      scores: this.scores,
      roundWinner: this.roundWinner,
      revealedAnswer: this.revealedAnswer,
      finished: this.finished,
    };
  }

  public end(_ctx: GameModuleContext): void {
    if (this.timer) clearTimeout(this.timer);
    this.timer = null;
  }
}
