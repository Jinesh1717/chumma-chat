export const BASE_EMOJI_WHITELIST = [
  '😂', '😄', '😎', '🥳', '🔥', '✨', '💬', '🎉', '🍵', '☕',
  '🎧', '🎮', '📚', '🌧️', '🍃', '⭐', '🎶', '💡', '🙌', '👍', '🫶',
] as const;

const WHITELIST_SET = new Set<string>(BASE_EMOJI_WHITELIST);

export function getIstPeriod(): 'morning' | 'day' | 'evening' | 'night' {
  let hour = 12;
  try {
    const s = new Intl.DateTimeFormat('en-US', {
      timeZone: 'Asia/Kolkata',
      hour: 'numeric',
      hour12: false,
    }).format(new Date());
    hour = Number(s) % 24;
  } catch {
    hour = new Date().getHours();
  }
  if (hour >= 5 && hour < 11) return 'morning';
  if (hour >= 11 && hour < 17) return 'day';
  if (hour >= 17 && hour < 20) return 'evening';
  return 'night';
}

export function getWeightedEmojiPool(): string[] {
  const period = getIstPeriod();
  const base = [...BASE_EMOJI_WHITELIST];
  if (period === 'morning') return [...base, '☀️', '🌤️', '☕', '☀️', '☕'];
  if (period === 'evening') return [...base, '🌇', '🎶', '🌇', '🎶'];
  if (period === 'night') return [...base, '🌙', '✨', '🌌', '🌙', '✨'];
  return base;
}

export function extractWhitelistedEmojis(text: string): string[] {
  const found: string[] = [];
  for (const e of BASE_EMOJI_WHITELIST) {
    if (text.includes(e) && WHITELIST_SET.has(e)) {
      found.push(e);
    }
  }
  return found;
}

export type BurstKind = 'match' | 'message' | 'win' | 'leave';

type BurstListener = (kind: BurstKind, emojis?: string[]) => void;
const burstListeners = new Set<BurstListener>();

export function subscribeEmojiBurst(fn: BurstListener): () => void {
  burstListeners.add(fn);
  return () => burstListeners.delete(fn);
}

export function triggerEmojiBurst(kind: BurstKind, emojis?: string[]): void {
  for (const fn of burstListeners) {
    fn(kind, emojis);
  }
}
