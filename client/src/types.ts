export interface UserSession {
  sessionToken: string;
  deviceId: string;
  pinSeed: number;
  pseudonym: string;
  avatarColor: string;
  avatarEmoji?: string;
}

export interface PresencePin {
  seed: number;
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
  status?: 'sending' | 'delivered';
  reactions?: Record<string, number>;
}

export interface ModerationWarning {
  message: string;
  category?: string;
  infractionCount?: number;
  cooldownSeconds?: number;
  timestamp: number;
}

export interface QueueStatus {
  onlineCount: number;
  queueCount: number;
  activeChatsCount: number;
}

export interface MatchData {
  roomId: string;
  partnerPseudonym: string;
  partnerColor: string;
  partnerEmoji?: string;
  partnerZone?: string;
  partnerSeed?: number;
  myPseudonym: string;
  myColor: string;
  myEmoji?: string;
  mySeed?: number;
}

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
  role: 'drawer' | 'guesser';
  prompt: string;
  maskedPrompt: string;
  solved: boolean;
  scores: Record<string, number>;
}

export interface GameChallenge {
  gameType: NonNullable<GameType>;
  challengerPseudonym: string;
}

export interface ZoneInfo {
  id: string;
  name: string;
  x: number;
  z: number;
  radius: number;
  color: string;
  description: string;
}

export interface CarControls {
  forward: boolean;
  backward: boolean;
  left: boolean;
  right: boolean;
  drift: boolean;
  interact: boolean;
  reset: boolean;
}

