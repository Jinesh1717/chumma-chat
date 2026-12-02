export type GameId =
  | 'connect4'
  | 'doodle'
  | 'wyr'
  | 'emoji-cinema'
  | 'trivia'
  | 'typing-race'
  | 'two-truths'
  | 'word-chain'
  | 'tictactoe'
  | 'rps';

export interface GameModuleContext {
  roomId: string;
  player1: string;
  player2: string;
  emitToRoom: (event: string, payload: unknown) => void;
  emitToPlayer: (socketId: string, event: string, payload: unknown) => void;
}

export interface IGameModule {
  readonly type: GameId;
  start(ctx: GameModuleContext): void;
  handleMove(ctx: GameModuleContext, socketId: string, payload: unknown): void | Promise<void>;
  getState(forSocketId?: string): unknown;
  end(ctx: GameModuleContext, reason?: string): void;
}
