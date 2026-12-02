import crypto from 'crypto';
import nodemailer from 'nodemailer';
import { v4 as uuidv4 } from 'uuid';
import { banStore } from './bans.js';

export const ALLOWED_DOMAIN = (process.env.ALLOWED_DOMAIN || 'gecidukki.ac.in').toLowerCase();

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
    console.warn('[auth] SERVER_SECRET not set; using ephemeral dev secret.');
    warnedAboutSecret = true;
  }
  return FALLBACK_DEV_SECRET;
}

export function hashEmail(email: string): string {
  return crypto
    .createHmac('sha256', getServerSecret())
    .update(email.trim().toLowerCase())
    .digest('hex');
}

function hashOtp(emailHash: string, code: string): string {
  return crypto
    .createHmac('sha256', getServerSecret())
    .update(`${emailHash}:${code}`)
    .digest('hex');
}

export interface IssuedSession {
  sessionToken: string;
  emailHash: string;
  pseudonym: string;
  avatarColor: string;
  domain: string;
  createdAt: number;
}

interface OtpRecord {
  otpHash: string;
  expiresAt: number;
  attempts: number;
  domain: string;
}

interface EmailRateRecord {
  timestamps: number[];
}

const OTP_TTL_MS = 10 * 60 * 1000; // 10 minutes
const OTP_MAX_ATTEMPTS = 5;
const EMAIL_RATE_WINDOW_MS = 10 * 60 * 1000;
const EMAIL_RATE_MAX = 5;

const otpStore = new Map<string, OtpRecord>();
const emailRateStore = new Map<string, EmailRateRecord>();
const issuedSessions = new Map<string, IssuedSession>();

const ROMANTIC_ADJECTIVES = [
  'Velvet', 'Crimson', 'Sweetheart', 'Starlight', 'Cupid', 'Ruby', 'Scarlet',
  'Rose', 'Blushing', 'Enchanted', 'Secret', 'Moonlit', 'Forever', 'Passionate',
  'Tender', 'Celestial', 'Dreamy', 'Cherry', 'Golden', 'Darling', 'Honey'
];

const ROMANTIC_NOUNS = [
  'Crush', 'Romance', 'Admirer', 'Flame', 'Drifter', 'Soul', 'Heart', 'Spark',
  'Serenade', 'Whisper', 'Charm', 'Dreamer', 'Rover', 'Cherub', 'Beloved',
  'Cupid', 'Beacon', 'Poet', 'Rose', 'Angel', 'Butterfly'
];

const CAR_COLORS = [
  '#e11d48', '#be123c', '#f43f5e', '#fb7185',
  '#4f46e5', '#6366f1', '#0ea5e9', '#10b981'
];

export function generatePseudonym(): { pseudonym: string; avatarColor: string } {
  const adj = ROMANTIC_ADJECTIVES[Math.floor(Math.random() * ROMANTIC_ADJECTIVES.length)];
  const noun = ROMANTIC_NOUNS[Math.floor(Math.random() * ROMANTIC_NOUNS.length)];
  const num = Math.floor(100 + Math.random() * 900);
  const color = CAR_COLORS[Math.floor(Math.random() * CAR_COLORS.length)];

  return {
    pseudonym: `${adj}${noun} #${num}`,
    avatarColor: color
  };
}

export function validateCollegeEmail(email: string): { valid: boolean; error?: string; domain?: string } {
  if (!email || typeof email !== 'string') {
    return { valid: false, error: 'Institutional college email is required.' };
  }

  const cleanEmail = email.trim().toLowerCase();
  const parts = cleanEmail.split('@');
  if (parts.length !== 2 || !parts[0] || !parts[1]) {
    return { valid: false, error: 'Invalid email address format.' };
  }

  const domainPart = parts[1];
  if (domainPart !== ALLOWED_DOMAIN && !domainPart.endsWith(`.${ALLOWED_DOMAIN}`)) {
    return {
      valid: false,
      error: `Access Denied: Only verified institutional accounts ending with @${ALLOWED_DOMAIN} are authorized.`
    };
  }

  return { valid: true, domain: domainPart };
}

function checkEmailRateLimit(emailHash: string): boolean {
  const now = Date.now();
  const rec = emailRateStore.get(emailHash) || { timestamps: [] };
  const recent = rec.timestamps.filter((t) => now - t < EMAIL_RATE_WINDOW_MS);
  if (recent.length >= EMAIL_RATE_MAX) {
    emailRateStore.set(emailHash, { timestamps: recent });
    return false;
  }
  recent.push(now);
  emailRateStore.set(emailHash, { timestamps: recent });
  return true;
}

async function sendOtpEmail(email: string, code: string, emailHash: string): Promise<void> {
  const smtpHost = process.env.SMTP_HOST;
  if (!smtpHost) {
    if (process.env.NODE_ENV === 'production') {
      throw new Error('SMTP_HOST must be configured in production to send OTP emails.');
    }
    // Development-only console output (never log raw email)
    console.log(`[DEV OTP] hash=${emailHash.slice(0, 12)} code=${code} (expires in 10m)`);
    return;
  }

  const transporter = nodemailer.createTransport({
    host: smtpHost,
    port: Number(process.env.SMTP_PORT || 587),
    secure: process.env.SMTP_SECURE === 'true',
    auth: process.env.SMTP_USER
      ? {
          user: process.env.SMTP_USER,
          pass: process.env.SMTP_PASS || '',
        }
      : undefined,
  });

  await transporter.sendMail({
    from: process.env.SMTP_FROM || `"Campus Lounge" <noreply@${ALLOWED_DOMAIN}>`,
    to: email,
    subject: 'Your Campus Lounge Verification Code',
    text: `Your verification code is ${code}. It expires in 10 minutes. Do not share this code with anyone.`,
  });
}

export async function requestOtp(email: string): Promise<{
  ok: boolean;
  status: number;
  error?: string;
  message: string;
}> {
  const validation = validateCollegeEmail(email);
  if (!validation.valid || !validation.domain) {
    return {
      ok: false,
      status: 403,
      error: 'DOMAIN_REJECTED',
      message: validation.error || 'Invalid college email.',
    };
  }

  const emailHash = hashEmail(email);
  const activeBan = banStore.getBan(emailHash);
  if (activeBan) {
    return {
      ok: false,
      status: 403,
      error: 'ACCOUNT_BANNED',
      message: activeBan.expiresAt
        ? `Your account is temporarily suspended until ${new Date(activeBan.expiresAt).toLocaleString()}. Reason: ${activeBan.reason}`
        : `Your account is permanently suspended. Reason: ${activeBan.reason}`,
    };
  }

  if (!checkEmailRateLimit(emailHash)) {
    return {
      ok: false,
      status: 429,
      error: 'RATE_LIMITED',
      message: 'Too many verification code requests for this email. Please wait 10 minutes.',
    };
  }

  const code = String(crypto.randomInt(100000, 1000000));
  const otpHash = hashOtp(emailHash, code);

  otpStore.set(emailHash, {
    otpHash,
    expiresAt: Date.now() + OTP_TTL_MS,
    attempts: 0,
    domain: validation.domain,
  });

  await sendOtpEmail(email.trim().toLowerCase(), code, emailHash);

  return {
    ok: true,
    status: 200,
    message: 'Verification code sent to your college email.',
  };
}

export function verifyOtp(email: string, code: string): {
  ok: boolean;
  status: number;
  error?: string;
  message?: string;
  data?: {
    sessionToken: string;
    pseudonym: string;
    avatarColor: string;
    allowedDomain: string;
  };
} {
  const validation = validateCollegeEmail(email);
  if (!validation.valid || !validation.domain) {
    return {
      ok: false,
      status: 403,
      error: 'DOMAIN_REJECTED',
      message: validation.error || 'Invalid college email.',
    };
  }

  const emailHash = hashEmail(email);
  const activeBan = banStore.getBan(emailHash);
  if (activeBan) {
    return {
      ok: false,
      status: 403,
      error: 'ACCOUNT_BANNED',
      message: activeBan.expiresAt
        ? `Your account is temporarily suspended. Reason: ${activeBan.reason}`
        : `Your account is permanently suspended. Reason: ${activeBan.reason}`,
    };
  }

  if (!checkEmailRateLimit(emailHash)) {
    return {
      ok: false,
      status: 429,
      error: 'RATE_LIMITED',
      message: 'Too many verification attempts. Please wait and request a new code.',
    };
  }

  const record = otpStore.get(emailHash);
  if (!record) {
    return {
      ok: false,
      status: 400,
      error: 'OTP_NOT_FOUND',
      message: 'No active verification code found. Please request a new code.',
    };
  }

  if (Date.now() > record.expiresAt) {
    otpStore.delete(emailHash);
    return {
      ok: false,
      status: 400,
      error: 'OTP_EXPIRED',
      message: 'Verification code expired. Please request a new code.',
    };
  }

  if (record.attempts >= OTP_MAX_ATTEMPTS) {
    otpStore.delete(emailHash);
    return {
      ok: false,
      status: 429,
      error: 'OTP_MAX_ATTEMPTS',
      message: 'Maximum verification attempts exceeded. Please request a new code.',
    };
  }

  record.attempts += 1;

  const cleanCode = String(code || '').trim();
  const candidateHash = hashOtp(emailHash, cleanCode);
  const a = Buffer.from(record.otpHash, 'hex');
  const b = Buffer.from(candidateHash, 'hex');
  const match = a.length === b.length && crypto.timingSafeEqual(a, b);

  if (!match) {
    const remaining = OTP_MAX_ATTEMPTS - record.attempts;
    if (remaining <= 0) {
      otpStore.delete(emailHash);
    }
    return {
      ok: false,
      status: 401,
      error: 'OTP_INVALID',
      message: remaining > 0
        ? `Invalid verification code. ${remaining} attempt(s) remaining.`
        : 'Invalid verification code. Maximum attempts exceeded; please request a new code.',
    };
  }

  // Success: consume OTP and issue ephemeral session token bound to emailHash (raw email discarded)
  otpStore.delete(emailHash);
  return createSessionForHash(emailHash, record.domain);
}

export interface SessionIssueResult {
  ok: boolean;
  status: number;
  error?: string;
  message?: string;
  data?: {
    sessionToken: string;
    pseudonym: string;
    avatarColor: string;
    allowedDomain: string;
  };
}

export function createSessionForHash(emailHash: string, domain: string): SessionIssueResult {
  const { pseudonym, avatarColor } = generatePseudonym();
  const sessionToken = uuidv4();

  const issued: IssuedSession = {
    sessionToken,
    emailHash,
    pseudonym,
    avatarColor,
    domain,
    createdAt: Date.now(),
  };

  issuedSessions.set(sessionToken, issued);

  return {
    ok: true,
    status: 200,
    data: {
      sessionToken,
      pseudonym,
      avatarColor,
      allowedDomain: domain,
    },
  };
}

export function issueDevSession(email: string): SessionIssueResult {
  if (process.env.NODE_ENV === 'production') {
    return {
      ok: false,
      status: 403,
      error: 'FORBIDDEN',
      message: 'Dev login is disabled in production.',
    };
  }

  const validation = validateCollegeEmail(email);
  if (!validation.valid || !validation.domain) {
    return {
      ok: false,
      status: 403,
      error: 'DOMAIN_REJECTED',
      message: validation.error || 'Invalid college email.',
    };
  }

  const emailHash = hashEmail(email);
  const activeBan = banStore.getBan(emailHash);
  if (activeBan) {
    return {
      ok: false,
      status: 403,
      error: 'ACCOUNT_BANNED',
      message: `Banned: ${activeBan.reason}`,
    };
  }

  return createSessionForHash(emailHash, validation.domain);
}

export function getIssuedSession(sessionToken: string): IssuedSession | undefined {
  return issuedSessions.get(sessionToken);
}

export function revokeIssuedSession(sessionToken: string): void {
  issuedSessions.delete(sessionToken);
}

// Helper for tests
export function _clearAuthStoresForTest(): void {
  otpStore.clear();
  emailRateStore.clear();
  issuedSessions.clear();
}
