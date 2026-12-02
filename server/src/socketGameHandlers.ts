import { Server, Socket } from 'socket.io';
import { Matchmaker } from './matchmaker.js';
import { RoomGameState, GameType } from './types.js';
import { IGameModule, GameModuleContext, GameId } from './games/types.js';
import { WyrGame } from './games/wyrGame.js';
import { EmojiCinemaGame } from './games/emojiCinemaGame.js';
import { TriviaGame } from './games/triviaGame.js';
import { TypingRaceGame } from './games/typingRaceGame.js';
import { TwoTruthsGame } from './games/twoTruthsGame.js';
import { WordChainGame } from './games/wordChainGame.js';
import { TicTacToeGame } from './games/ticTacToeGame.js';
import { RpsGame } from './games/rpsGame.js';

export const DOODLE_WORDS = [
  'Hostel Maggi', 'Canteen Samosa', 'Internal Exam', 'Strict Professor',
  'Last Bench', 'Attendance Proxy', 'Electric Kettle', 'Lab Viva',
  'College Bus', 'All-Nighter', 'Assignment Deadline', 'Broken Wi-Fi',
  'Library Snooze', 'Fake Sick Note', 'Spilled Coffee', 'Classroom Clock',
  'Group Project', 'Paper Airplane', 'Bunking Class', 'Backlog Record'
];

export class GameEngine {
  private io: Server;
  private matchmaker: Matchmaker;
  private roomGames: Map<string, RoomGameState> = new Map();
  private moduleGames: Map<string, { module: IGameModule; ctx: GameModuleContext }> = new Map();

  constructor(io: Server, matchmaker: Matchmaker) {
    this.io = io;
    this.matchmaker = matchmaker;
  }

  private createModule(gameType: GameId): IGameModule | null {
    switch (gameType) {
      case 'wyr':
        return new WyrGame();
      case 'emoji-cinema':
        return new EmojiCinemaGame();
      case 'trivia':
        return new TriviaGame();
      case 'typing-race':
        return new TypingRaceGame();
      case 'two-truths':
        return new TwoTruthsGame();
      case 'word-chain':
        return new WordChainGame();
      case 'tictactoe':
        return new TicTacToeGame();
      case 'rps':
        return new RpsGame();
      default:
        return null;
    }
  }

  public getOrCreateRoomGame(roomId: string, p1: string, p2: string): RoomGameState {
    let state = this.roomGames.get(roomId);
    if (!state) {
      state = {
        roomId,
        activeGame: null,
        player1: p1,
        player2: p2,
        lastSoundboardTimestamp: 0
      };
      this.roomGames.set(roomId, state);
    }
    return state;
  }

  public cleanupRoom(roomId: string): void {
    const modEntry = this.moduleGames.get(roomId);
    if (modEntry) {
      modEntry.module.end(modEntry.ctx, 'room_closed');
      this.moduleGames.delete(roomId);
    }
    this.roomGames.delete(roomId);
  }

  // --- 1. CHALLENGE & ACCEPT ---
  public handleChallenge(socket: Socket, gameType: NonNullable<GameType>): void {
    const session = this.matchmaker.getSession(socket.id);
    if (!session || !session.currentRoomId || !session.partnerSocketId) return;

    const partnerSocket = this.io.sockets.sockets.get(session.partnerSocketId);
    if (partnerSocket) {
      partnerSocket.emit('game_challenged', {
        gameType,
        challengerPseudonym: session.pseudonym
      });
    }
  }

  public handleAccept(socket: Socket, gameType: NonNullable<GameType>): void {
    const session = this.matchmaker.getSession(socket.id);
    if (!session || !session.currentRoomId || !session.partnerSocketId) return;

    const roomId = session.currentRoomId;
    const prevMod = this.moduleGames.get(roomId);
    if (prevMod) {
      prevMod.module.end(prevMod.ctx, 'replaced');
      this.moduleGames.delete(roomId);
    }

    const roomGame = this.getOrCreateRoomGame(roomId, session.partnerSocketId, socket.id);
    roomGame.activeGame = gameType;

    // Handle modular server-authoritative games
    const mod = this.createModule(gameType);
    if (mod) {
      const ctx: GameModuleContext = {
        roomId,
        player1: roomGame.player1,
        player2: roomGame.player2,
        emitToRoom: (ev, payload) => this.io.to(roomId).emit(ev, payload),
        emitToPlayer: (sid, ev, payload) => {
          const target = this.io.sockets.sockets.get(sid);
          if (target) target.emit(ev, payload);
        },
      };
      this.moduleGames.set(roomId, { module: mod, ctx });
      this.io.to(roomId).emit('game_started', {
        gameType,
        player1: roomGame.player1,
        player2: roomGame.player2,
      });
      mod.start(ctx);
      return;
    }

    if (gameType === 'connect4') {
      // 6 rows x 7 cols
      const board = Array.from({ length: 6 }, () => Array(7).fill(0));
      roomGame.connect4 = {
        board,
        currentTurn: roomGame.player1, // Challenger goes first (Player 1)
        winner: null,
        winningCells: []
      };

      this.io.to(roomId).emit('game_started', {
        gameType: 'connect4',
        connect4State: roomGame.connect4,
        player1: roomGame.player1,
        player2: roomGame.player2
      });
    } else if (gameType === 'doodle') {
      const prompt = DOODLE_WORDS[Math.floor(Math.random() * DOODLE_WORDS.length)];
      // Mask prompt with underscores for guesser
      const masked = prompt.replace(/[a-zA-Z]/g, '_');

      roomGame.doodle = {
        drawerSocketId: roomGame.player1, // Challenger draws first
        prompt,
        maskedPrompt: masked,
        round: 1,
        solved: false,
        scores: {
          [roomGame.player1]: 0,
          [roomGame.player2]: 0
        }
      };

      // Send unmasked secret prompt to drawer only
      const drawerSocket = this.io.sockets.sockets.get(roomGame.player1);
      const guesserSocket = this.io.sockets.sockets.get(roomGame.player2);

      if (drawerSocket) {
        drawerSocket.emit('game_started', {
          gameType: 'doodle',
          role: 'drawer',
          prompt: roomGame.doodle.prompt,
          maskedPrompt: roomGame.doodle.prompt,
          scores: roomGame.doodle.scores
        });
      }

      if (guesserSocket) {
        guesserSocket.emit('game_started', {
          gameType: 'doodle',
          role: 'guesser',
          maskedPrompt: roomGame.doodle.maskedPrompt,
          scores: roomGame.doodle.scores
        });
      }
    }
  }

  public handleDecline(socket: Socket): void {
    const session = this.matchmaker.getSession(socket.id);
    if (!session || !session.partnerSocketId) return;

    const partnerSocket = this.io.sockets.sockets.get(session.partnerSocketId);
    if (partnerSocket) {
      partnerSocket.emit('game_declined', {
        declinerPseudonym: session.pseudonym
      });
    }
  }

  // --- 2. CONNECT-4 MOVES ---
  public handleConnect4Move(socket: Socket, col: number): void {
    const session = this.matchmaker.getSession(socket.id);
    if (!session || !session.currentRoomId) return;

    const roomGame = this.roomGames.get(session.currentRoomId);
    if (!roomGame || roomGame.activeGame !== 'connect4' || !roomGame.connect4) return;

    const c4 = roomGame.connect4;
    if (c4.winner) return; // Game already over
    if (c4.currentTurn !== socket.id) return; // Not this player's turn
    if (col < 0 || col > 6) return;

    // Find lowest open row in this column
    let targetRow = -1;
    for (let r = 5; r >= 0; r--) {
      if (c4.board[r][col] === 0) {
        targetRow = r;
        break;
      }
    }
    if (targetRow === -1) return; // Column is full

    const playerNumber = socket.id === roomGame.player1 ? 1 : 2;
    c4.board[targetRow][col] = playerNumber;

    // Check win condition
    const winCells = this.checkConnect4Win(c4.board, targetRow, col, playerNumber);
    if (winCells) {
      c4.winner = socket.id;
      c4.winningCells = winCells;
    } else if (this.checkConnect4Draw(c4.board)) {
      c4.winner = 'draw';
    } else {
      // Toggle turn
      c4.currentTurn = socket.id === roomGame.player1 ? roomGame.player2 : roomGame.player1;
    }

    this.io.to(session.currentRoomId).emit('connect4_update', c4);
  }

  private checkConnect4Win(
    board: number[][],
    row: number,
    col: number,
    player: number
  ): [number, number][] | null {
    const directions: [number, number][] = [
      [0, 1],   // Horizontal
      [1, 0],   // Vertical
      [1, 1],   // Diagonal down-right
      [1, -1]   // Diagonal down-left
    ];

    for (const [dr, dc] of directions) {
      const cells: [number, number][] = [[row, col]];

      // Step positive
      let r = row + dr;
      let c = col + dc;
      while (r >= 0 && r < 6 && c >= 0 && c < 7 && board[r][c] === player) {
        cells.push([r, c]);
        r += dr;
        c += dc;
      }

      // Step negative
      r = row - dr;
      c = col - dc;
      while (r >= 0 && r < 6 && c >= 0 && c < 7 && board[r][c] === player) {
        cells.push([r, c]);
        r -= dr;
        c -= dc;
      }

      if (cells.length >= 4) {
        return cells;
      }
    }
    return null;
  }

  private checkConnect4Draw(board: number[][]): boolean {
    return board[0].every(cell => cell !== 0);
  }

  // --- 3. QUICK DOODLE SYNCHRONIZATION ---
  public handleCanvasStroke(socket: Socket, strokeData: any): void {
    const session = this.matchmaker.getSession(socket.id);
    if (!session || !session.partnerSocketId) return;

    const partnerSocket = this.io.sockets.sockets.get(session.partnerSocketId);
    if (partnerSocket) {
      partnerSocket.emit('sync_canvas_stroke', strokeData);
    }
  }

  public handleClearCanvas(socket: Socket): void {
    const session = this.matchmaker.getSession(socket.id);
    if (!session || !session.partnerSocketId) return;

    const partnerSocket = this.io.sockets.sockets.get(session.partnerSocketId);
    if (partnerSocket) {
      partnerSocket.emit('clear_canvas');
    }
  }

  public handleDoodleGuess(socket: Socket, guessText: string): void {
    const session = this.matchmaker.getSession(socket.id);
    if (!session || !session.currentRoomId) return;

    const roomGame = this.roomGames.get(session.currentRoomId);
    if (!roomGame || roomGame.activeGame !== 'doodle' || !roomGame.doodle) return;

    const doodle = roomGame.doodle;
    if (doodle.solved) return;
    if (doodle.drawerSocketId === socket.id) return; // Drawer cannot guess

    const cleanGuess = guessText.trim().toLowerCase();
    const cleanPrompt = doodle.prompt.toLowerCase();

    if (cleanGuess === cleanPrompt) {
      doodle.solved = true;
      doodle.scores[socket.id] = (doodle.scores[socket.id] || 0) + 100;
      doodle.scores[doodle.drawerSocketId] = (doodle.scores[doodle.drawerSocketId] || 0) + 50;

      this.io.to(session.currentRoomId).emit('doodle_solved', {
        winnerSocketId: socket.id,
        winnerPseudonym: session.pseudonym,
        prompt: doodle.prompt,
        scores: doodle.scores
      });
    }
  }

  // --- 4. SHARED SOUNDBOARD WITH 4-SECOND DEBOUNCE ---
  public handleSoundboard(socket: Socket, soundId: string): boolean {
    const session = this.matchmaker.getSession(socket.id);
    if (!session || !session.currentRoomId) return false;

    const roomGame = this.getOrCreateRoomGame(
      session.currentRoomId,
      socket.id,
      session.partnerSocketId || ''
    );

    const now = Date.now();
    if (now - roomGame.lastSoundboardTimestamp < 4000) {
      socket.emit('soundboard_cooldown', {
        remainingMs: 4000 - (now - roomGame.lastSoundboardTimestamp)
      });
      return false;
    }

    roomGame.lastSoundboardTimestamp = now;

    // Broadcast sound to both participants in room
    this.io.to(session.currentRoomId).emit('soundboard_played', {
      soundId,
      senderPseudonym: session.pseudonym
    });
    return true;
  }

  public handleModuleAction(socket: Socket, gameType: GameId, payload: unknown): void {
    const session = this.matchmaker.getSession(socket.id);
    if (!session || !session.currentRoomId) return;

    const entry = this.moduleGames.get(session.currentRoomId);
    if (!entry || entry.module.type !== gameType) return;
    entry.module.handleMove(entry.ctx, socket.id, payload);
  }

  // --- 5. END / RESET GAME ---
  public handleEndGame(socket: Socket): void {
    const session = this.matchmaker.getSession(socket.id);
    if (!session || !session.currentRoomId) return;

    const modEntry = this.moduleGames.get(session.currentRoomId);
    if (modEntry) {
      modEntry.module.end(modEntry.ctx, 'ended_by_user');
      this.moduleGames.delete(session.currentRoomId);
    }

    const roomGame = this.roomGames.get(session.currentRoomId);
    if (roomGame) {
      roomGame.activeGame = null;
      roomGame.connect4 = undefined;
      roomGame.doodle = undefined;
    }

    this.io.to(session.currentRoomId).emit('game_ended');
  }
}
