import { IGameModule, GameModuleContext } from './types.js';
import { WYR_BANK, WyrQuestion } from './banks.js';

function pickRandom<T>(arr: T[], count: number): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy.slice(0, count);
}

export class WyrGame implements IGameModule {
  public readonly type = 'wyr' as const;
  private questions: WyrQuestion[] = [];
  private roundIndex = 0;
  private choices: Record<string, 'A' | 'B' | null> = {};
  private revealed = false;
  private matchCount = 0;
  private finished = false;
  private history: Array<{ question: WyrQuestion; p1Choice: 'A' | 'B'; p2Choice: 'A' | 'B'; matched: boolean }> = [];
  private timer: NodeJS.Timeout | null = null;

  public start(ctx: GameModuleContext): void {
    this.questions = pickRandom(WYR_BANK, 6);
    this.roundIndex = 0;
    this.choices = { [ctx.player1]: null, [ctx.player2]: null };
    this.revealed = false;
    this.matchCount = 0;
    this.finished = false;
    this.history = [];
    this.broadcast(ctx);
  }

  public handleMove(ctx: GameModuleContext, socketId: string, payload: unknown): void {
    if (this.finished || this.revealed) return;
    const choice = (payload as { choice?: string })?.choice;
    if (choice !== 'A' && choice !== 'B') return;
    if (this.choices[socketId] !== null) return;

    this.choices[socketId] = choice;

    const p1c = this.choices[ctx.player1];
    const p2c = this.choices[ctx.player2];

    if (p1c && p2c) {
      this.revealed = true;
      const matched = p1c === p2c;
      if (matched) this.matchCount++;
      this.history.push({
        question: this.questions[this.roundIndex],
        p1Choice: p1c,
        p2Choice: p2c,
        matched,
      });
      this.broadcast(ctx);

      this.timer = setTimeout(() => {
        if (this.roundIndex + 1 >= this.questions.length) {
          this.finished = true;
          this.broadcast(ctx);
        } else {
          this.roundIndex++;
          this.choices = { [ctx.player1]: null, [ctx.player2]: null };
          this.revealed = false;
          this.broadcast(ctx);
        }
      }, 2200);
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
    const myChoice = forSocketId ? this.choices[forSocketId] : null;
    const partnerAnswered = Object.entries(this.choices).some(
      ([id, c]) => id !== forSocketId && c !== null
    );
    return {
      roundIndex: this.roundIndex,
      totalRounds: this.questions.length,
      currentQuestion: this.questions[this.roundIndex],
      myChoice,
      partnerAnswered,
      revealed: this.revealed,
      revealedChoices: this.revealed ? this.choices : null,
      matchCount: this.matchCount,
      finished: this.finished,
      history: this.finished ? this.history : [],
    };
  }

  public end(_ctx: GameModuleContext): void {
    if (this.timer) clearTimeout(this.timer);
    this.timer = null;
  }
}
