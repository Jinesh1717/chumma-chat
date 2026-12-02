import { z } from 'zod';

export const joinQueueSchema = z.object({
  zone: z.string().max(64).optional(),
}).optional();

export const messageSendSchema = z.object({
  text: z.string().min(1).max(1000),
});

export const typingSchema = z.object({
  isTyping: z.boolean(),
});

export const reportBlockSchema = z.object({
  reason: z.string().max(200).optional(),
}).optional();

const ALL_GAME_TYPES = [
  'doodle',
  'connect4',
  'wyr',
  'emoji-cinema',
  'trivia',
  'typing-race',
  'two-truths',
  'word-chain',
  'tictactoe',
  'rps',
] as const;

export const challengeGameSchema = z.object({
  gameType: z.enum(ALL_GAME_TYPES),
});

export const acceptGameSchema = z.object({
  gameType: z.enum(ALL_GAME_TYPES),
});

export const gameActionSchema = z.object({
  gameType: z.enum(ALL_GAME_TYPES),
  payload: z.record(z.string(), z.unknown()),
});

export const gameMoveSchema = z.object({
  col: z.number().int().min(0).max(6),
});

export const canvasStrokeSchema = z.object({
  prevX: z.number().min(0).max(1),
  prevY: z.number().min(0).max(1),
  currX: z.number().min(0).max(1),
  currY: z.number().min(0).max(1),
  color: z.string().max(24),
  size: z.number().min(1).max(32),
});

export const guessDoodleSchema = z.object({
  guess: z.string().min(1).max(120),
});

export const triggerSoundboardSchema = z.object({
  soundId: z.enum(['vine-boom', 'bruh', 'cricket', 'suspense', 'badumtss', 'airhorn']),
});

export const sendIcebreakerSchema = z.object({
  question: z.string().min(1).max(300),
});

export const messageReactionSchema = z.object({
  messageId: z.string().min(1).max(64),
  emoji: z.enum(['👍', '😂', '🔥', '🎉', '🙌']),
});

export const updateProfileSchema = z.object({
  pseudonym: z.string().min(2).max(24).optional(),
  avatarColor: z.string().regex(/^#[0-9a-fA-F]{6}$/).optional(),
  avatarEmoji: z.string().min(1).max(8).optional(),
});

/**
 * Per-socket sliding-window rate limiter.
 */
export class SocketRateLimiter {
  private buckets: Map<string, number[]> = new Map();

  public allow(socketId: string, event: string, maxRequests: number, windowMs: number): boolean {
    const key = `${socketId}:${event}`;
    const now = Date.now();
    const timestamps = this.buckets.get(key) || [];
    const recent = timestamps.filter((t) => now - t < windowMs);

    if (recent.length >= maxRequests) {
      this.buckets.set(key, recent);
      return false;
    }

    recent.push(now);
    this.buckets.set(key, recent);
    return true;
  }

  public clearSocket(socketId: string): void {
    const prefix = `${socketId}:`;
    for (const key of this.buckets.keys()) {
      if (key.startsWith(prefix)) {
        this.buckets.delete(key);
      }
    }
  }
}
