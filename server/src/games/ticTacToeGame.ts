import { IGameModule, GameModuleContext } from './types.js';

const WIN_LINES = [
  [0, 1, 2], [3, 4, 5], [6, 7, 8],
  [0, 3, 6], [1, 4, 7], [2, 5, 8],
  [0, 4, 8], [2, 4, 6],
];

export class TicTacToeGame implements IGameModule {
  public readonly type = 'tictactoe' as const;
  private board: (null | 'X' | 'O')[] = Array(9).fill(null);
  private currentTurn = '';
  private winner: string | 'draw' | null = null;
  private winLine: number[] = [];

  public start(ctx: GameModuleContext): void {
    this.board = Array(9).fill(null);
    this.currentTurn = ctx.player1;
    this.winner = null;
    this.winLine = [];
    this.broadcast(ctx);
  }

  public handleMove(ctx: GameModuleContext, socketId: string, payload: unknown): void {
    if (this.winner || socketId !== this.currentTurn) return;
    const index = (payload as { index?: number })?.index;
    if (typeof index !== 'number' || index < 0 || index > 8 || this.board[index] !== null) return;

    const mark = socketId === ctx.player1 ? 'X' : 'O';
    this.board[index] = mark;

    for (const line of WIN_LINES) {
      const [a, b, c] = line;
      if (this.board[a] && this.board[a] === this.board[b] && this.board[a] === this.board[c]) {
        this.winner = socketId;
        this.winLine = line;
        this.broadcast(ctx);
        return;
      }
    }

    if (this.board.every((cell) => cell !== null)) {
      this.winner = 'draw';
    } else {
      this.currentTurn = socketId === ctx.player1 ? ctx.player2 : ctx.player1;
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
      board: this.board,
      currentTurn: this.currentTurn,
      winner: this.winner,
      winLine: this.winLine,
    };
  }

  public end(_ctx: GameModuleContext): void {}
}
