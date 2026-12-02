export interface AuthenticatedUser {
  id: string; // Internal unique hash/id (NEVER exposed to peers)
  email: string; // Real institutional email (NEVER exposed to frontend/peers)
  domain: string;
  isVerified: boolean;
  avatarColor: string;
}

export interface UserSession {
  socketId: string;
  sessionToken: string;
  emailHash: string;
  pseudonym: string;
  avatarColor: string;
  avatarEmoji?: string;
  zone: string;
  inQueue: boolean;
  currentRoomId: string | null;
  partnerSocketId: string | null;
  infractionCount: number;
  invalidPayloadCount: number;
  cooldownUntil: number | null;
  blockedUserIds: Set<string>; // Persistent across session: will not pair again
  createdAt: number;
}

export interface ChatMessage {
  id: string;
  senderPseudonym: string;
  senderColor: string;
  senderEmoji?: string;
  text: string;
  timestamp: number;
  isSelf?: boolean;
  isSystem?: boolean;
  isIcebreaker?: boolean;
}

export interface ModerationResult {
  allowed: boolean;
  reason?: string;
  category?: 'gender' | 'contact' | 'profanity' | 'length' | 'cooldown' | 'sexual' | 'solicitation' | 'harassment';
  ruleMatched?: string;
}

export interface QueueStatus {
  onlineCount: number;
  queueCount: number;
  activeChatsCount: number;
}

// Mini-game types
export type GameType =
  | 'doodle'
  | 'connect4'
  | 'wyr'
  | 'emoji-cinema'
  | 'trivia'
  | 'typing-race'
  | 'two-truths'
  | 'word-chain'
  | 'tictactoe'
  | 'rps'
  | null;

export interface Connect4State {
  board: number[][]; // 6 rows x 7 cols: 0=empty, 1=player 1, 2=player 2
  currentTurn: string; // socketId
  winner: string | 'draw' | null;
  winningCells: [number, number][];
}

export interface DoodleState {
  drawerSocketId: string;
  prompt: string;
  maskedPrompt: string;
  round: number;
  solved: boolean;
  scores: Record<string, number>;
}

export interface RoomGameState {
  roomId: string;
  activeGame: GameType;
  player1: string; // socketId
  player2: string; // socketId
  connect4?: Connect4State;
  doodle?: DoodleState;
  lastSoundboardTimestamp: number;
}
