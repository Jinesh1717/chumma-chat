import { IGameModule, GameModuleContext } from './types.js';

type RpsChoice = 'rock' | 'paper' | 'scissors';

function beats(a: RpsChoice, b: RpsChoice): boolean {
  return (
    (a === 'rock' && b === 'scissors') ||
    (a === 'paper' && b === 'rock') ||
    (a === 'scissors' && b === 'paper')
  );
}

export class RpsGame implements IGameModule {
  public readonly type = 'rps' as const;
  private round = 1;
  private maxRounds = 5;
  private choices: Record<string, RpsChoice | null> = {};
  private scores: Record<string, number> = {};
  private lastRoundResult: {
    p1Choice: RpsChoice;
    p2Choice: RpsChoice;
    winner: string | 'draw';
  } | null = null;
  private winner: string | 'draw' | null = null;

  public start(ctx: GameModuleContext): void {
    this.round = 1;
    this.choices = { [ctx.player1]: null, [ctx.player2]: null };
    this.scores = { [ctx.player1]: 0, [ctx.player2]: 0 };
    this.lastRoundResult = null;
    this.winner = null;
    this.broadcast(ctx);
  }

  public handleMove(ctx: GameModuleContext, socketId: string, payload: unknown): void {
    if (this.winner) return;
    const choice = (payload as { choice?: string })?.choice;
    if (choice !== 'rock' && choice !== 'paper' && choice !== 'scissors') return;
    if (this.choices[socketId] !== null) return;

    this.choices[socketId] = choice;

    const c1 = this.choices[ctx.player1];
    const c2 = this.choices[ctx.player2];

    if (c1 && c2) {
      let roundWinner: string | 'draw' = 'draw';
      if (beats(c1, c2)) {
        roundWinner = ctx.player1;
        this.scores[ctx.player1]++;
      } else if (beats(c2, c1)) {
        roundWinner = ctx.player2;
        this.scores[ctx.player2]++;
      }

      this.lastRoundResult = { p1Choice: c1, p2Choice: c2, winner: roundWinner };

      if (this.scores[ctx.player1] >= 3) {
        this.winner = ctx.player1;
      } else if (this.scores[ctx.player2] >= 3) {
        this.winner = ctx.player2;
      } else if (this.round >= this.maxRounds) {
        if (this.scores[ctx.player1] > this.scores[ctx.player2]) this.winner = ctx.player1;
        else if (this.scores[ctx.player2] > this.scores[ctx.player1]) this.winner = ctx.player2;
        else this.winner = 'draw';
      } else {
        this.round++;
        this.choices = { [ctx.player1]: null, [ctx.player2]: null };
      }
    }

    this.broadcast(ctx);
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
    return {
      round: this.round,
      maxRounds: this.maxRounds,
      myChoice: forSocketId ? this.choices[forSocketId] : null,
      partnerPicked: Object.entries(this.choices).some(
        ([id, c]) => id !== forSocketId && c !== null
      ),
      scores: this.scores,
      lastRoundResult: this.lastRoundResult,
      winner: this.winner,
    };
  }

  public end(_ctx: GameModuleContext): void {}
}
