import crypto from 'crypto';
import { v4 as uuidv4 } from 'uuid';

const FALLBACK_DEV_SECRET = crypto.randomBytes(32).toString('hex');
let warnedAboutSecret = false;

export function getServerSecret(): string {
  const envSecret = process.env.SERVER_SECRET;
  if (envSecret && envSecret.length >= 16) {
    return envSecret;
  }
  if (process.env.NODE_ENV === 'production') {
    throw new Error('SERVER_SECRET must be set to a strong secret in production.');
  }
  if (!warnedAboutSecret) {
    console.warn('[session] SERVER_SECRET not set; using ephemeral dev secret.');
    warnedAboutSecret = true;
  }
  return FALLBACK_DEV_SECRET;
}

export function hashIdentifier(value: string): string {
  return crypto
    .createHmac('sha256', getServerSecret())
    .update(value.trim())
    .digest('hex');
}

export interface IssuedSession {
  sessionId: string;
  sessionToken: string;
  deviceId: string;
  pseudonym: string;
  avatarColor: string;
  avatarEmoji?: string;
  pinSeed: number;
  createdAt: number;
}

const issuedSessions = new Map<string, IssuedSession>();

const NEUTRAL_ADJECTIVES = [
  'Quiet', 'Misty', 'Breezy', 'Clever', 'Calm', 'Swift', 'Bright', 'Steady',
  'Sunny', 'Silver', 'Amber', 'Cedar', 'Coral', 'Dusk', 'Echo', 'Fresh',
  'Green', 'Happy', 'Kind', 'Lively', 'Maple', 'Noble'
];

const NEUTRAL_NOUNS = [
  'Banyan', 'Crew', 'Hill', 'Squad', 'Owl', 'Runner', 'Hiker', 'Coder',
  'Sketch', 'Reader', 'Camper', 'Drifter', 'Pilot', 'Rover', 'Walker',
  'Sprout', 'Pebble', 'River', 'Cloud', 'Lantern', 'Compass', 'Notebook'
];

const BADGE_COLORS = [
  '#4f46e5', '#6366f1', '#0ea5e9', '#10b981',
  '#f59e0b', '#8b5cf6', '#14b8a6', '#64748b'
];

export function generatePseudonym(): { pseudonym: string; avatarColor: string } {
  const adj = NEUTRAL_ADJECTIVES[Math.floor(Math.random() * NEUTRAL_ADJECTIVES.length)];
  const noun = NEUTRAL_NOUNS[Math.floor(Math.random() * NEUTRAL_NOUNS.length)];
  const num = Math.floor(100 + Math.random() * 900);
  const color = BADGE_COLORS[Math.floor(Math.random() * BADGE_COLORS.length)];

  return {
    pseudonym: `${adj}${noun} #${num}`,
    avatarColor: color,
  };
}

export function createAnonymousSession(params: {
  deviceId: string;
  pseudonym?: string;
  avatarColor?: string;
  avatarEmoji?: string;
}): IssuedSession {
  const generated = generatePseudonym();
  const sessionId = uuidv4();
  const sessionToken = uuidv4();
  const pinSeed = crypto.randomInt(1, 1_000_000);

  const issued: IssuedSession = {
    sessionId,
    sessionToken,
    deviceId: params.deviceId,
    pseudonym: params.pseudonym || generated.pseudonym,
    avatarColor: params.avatarColor || generated.avatarColor,
    avatarEmoji: params.avatarEmoji,
    pinSeed,
    createdAt: Date.now(),
  };

  issuedSessions.set(sessionToken, issued);
  return issued;
}

export function getIssuedSession(sessionToken: string): IssuedSession | undefined {
  return issuedSessions.get(sessionToken);
}

export function revokeIssuedSession(sessionToken: string): void {
  issuedSessions.delete(sessionToken);
}

export function _clearSessionStoresForTest(): void {
  issuedSessions.clear();
}
