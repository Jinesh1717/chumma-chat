import express, { Request, Response, NextFunction } from 'express';
import http from 'http';
import path from 'path';
import fs from 'fs';
import crypto from 'crypto';
import { fileURLToPath } from 'url';
import { Server, Socket } from 'socket.io';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import rateLimit from 'express-rate-limit';
import dotenv from 'dotenv';
import { z } from 'zod';
import { v4 as uuidv4 } from 'uuid';
import {
  createAnonymousSession,
  getIssuedSession,
  getServerSecret,
  hashIdentifier,
} from './session.js';
import { banStore } from './bans.js';
import { sanitizeText, moderateMessage, moderateMessageWithContext } from './moderation.js';
import { Matchmaker } from './matchmaker.js';
import { GameEngine } from './socketGameHandlers.js';
import { ChatMessage } from './types.js';
import {
  joinQueueSchema,
  messageSendSchema,
  typingSchema,
  reportBlockSchema,
  challengeGameSchema,
  acceptGameSchema,
  gameActionSchema,
  gameMoveSchema,
  canvasStrokeSchema,
  guessDoodleSchema,
  triggerSoundboardSchema,
  sendIcebreakerSchema,
  messageReactionSchema,
  updateProfileSchema,
  SocketRateLimiter,
} from './validation.js';

dotenv.config();

const PORT = Number(process.env.PORT || 4000);
const IS_PROD = process.env.NODE_ENV === 'production';
const MAX_SOCKETS_PER_IP = Number(process.env.MAX_SOCKETS_PER_IP || 3);

function getAllowedOrigins(): string[] {
  const raw = process.env.CLIENT_ORIGIN;
  if (raw && raw.trim().length > 0) {
    return raw.split(',').map((s) => s.trim()).filter(Boolean);
  }
  if (IS_PROD) {
    return [];
  }
  return ['http://localhost:5173', 'http://localhost:4000'];
}

function parseCookieHeader(cookieHeader: string | undefined): Record<string, string> {
  const out: Record<string, string> = {};
  if (!cookieHeader) return out;
  for (const part of cookieHeader.split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const k = part.slice(0, idx).trim();
    const v = decodeURIComponent(part.slice(idx + 1).trim());
    out[k] = v;
  }
  return out;
}

function signCookiePayload(payload: string): string {
  const sig = crypto.createHmac('sha256', getServerSecret()).update(payload).digest('hex');
  return `${payload}.${sig}`;
}

function verifySignedCookie(signed: string | undefined): string | null {
  if (!signed) return null;
  const idx = signed.lastIndexOf('.');
  if (idx === -1) return null;
  const payload = signed.slice(0, idx);
  const sig = signed.slice(idx + 1);
  const expected = crypto.createHmac('sha256', getServerSecret()).update(payload).digest('hex');
  const a = Buffer.from(sig, 'utf8');
  const b = Buffer.from(expected, 'utf8');
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  return payload;
}

async function verifyTurnstile(token: string | undefined, remoteIp: string): Promise<boolean> {
  const secret = process.env.TURNSTILE_SECRET;
  if (!IS_PROD || !secret) {
    if (!secret && IS_PROD) {
      console.warn('[turnstile] TURNSTILE_SECRET not set in production; skipping check.');
    }
    return true;
  }
  if (!token) return false;

  try {
    const res = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        secret,
        response: token,
        remoteip: remoteIp,
      }),
    });
    const data = (await res.json()) as { success?: boolean };
    return Boolean(data.success);
  } catch {
    return false;
  }
}

export function createCampusServer() {
  const MAX_SOCKETS_PER_IP = Number(process.env.MAX_SOCKETS_PER_IP || 3);
  const app = express();
  const server = http.createServer(app);

  // Trust proxy for Render / reverse proxies
  app.set('trust proxy', 1);

  app.use(
    helmet({
      contentSecurityPolicy: false,
    })
  );

  const allowedOrigins = getAllowedOrigins();
  const corsOptions: cors.CorsOptions = {
    origin: (origin, callback) => {
      if (!origin) return callback(null, true);
      if (allowedOrigins.includes(origin)) {
        return callback(null, true);
      }
      return callback(new Error('CORS origin not allowed'));
    },
    methods: ['GET', 'POST'],
    credentials: true,
  };

  app.use(cors(corsOptions));
  app.use(cookieParser());
  app.use(express.json({ limit: '16kb' }));

  const io = new Server(server, {
    cors: corsOptions,
  });

  const matchmaker = new Matchmaker(io);
  const gameEngine = new GameEngine(io, matchmaker);
  const socketRateLimiter = new SocketRateLimiter();
  const socketsPerIp = new Map<string, number>();

  // ==========================================
  // RATE LIMITERS (REST)
  // ==========================================
  const globalApiLimiter = rateLimit({
    windowMs: 60 * 1000,
    max: 120,
    standardHeaders: true,
    legacyHeaders: false,
  });

  const sessionLimiter = rateLimit({
    windowMs: 10 * 60 * 1000,
    max: 20,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
      success: false,
      error: 'RATE_LIMITED',
      message: 'Too many session requests. Please wait a few minutes.',
    },
  });

  app.use('/api', globalApiLimiter);

  // ==========================================
  // REST ENDPOINTS
  // ==========================================
  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({
      status: 'ok',
      product: 'Chumma Chat',
      turnstileSiteKey: process.env.TURNSTILE_SITE_KEY || null,
      stats: matchmaker.getStats(),
      pins: matchmaker.getPresencePins(),
      timestamp: Date.now(),
    });
  });

  const createSessionSchema = z.object({
    nickname: z.string().max(24).optional(),
    avatar: z.string().max(8).optional(),
    avatarColor: z.string().regex(/^#[0-9a-fA-F]{6}$/).optional(),
    turnstileToken: z.string().max(4096).optional(),
    deviceId: z.string().uuid().optional(),
  });

  app.post('/api/session', sessionLimiter, async (req: Request, res: Response) => {
    const parsed = createSessionSchema.safeParse(req.body || {});
    if (!parsed.success) {
      return res.status(400).json({
        success: false,
        error: 'INVALID_INPUT',
        message: 'Invalid session parameters.',
      });
    }

    const rawIp = req.ip || req.socket.remoteAddress || 'unknown';
    const ipHash = hashIdentifier(rawIp);

    // Note: without login, deviceId/IP bans are evadable friction only.
    const cookieDevice = verifySignedCookie(req.cookies?.chumma_device);
    const deviceId = cookieDevice || parsed.data.deviceId || uuidv4();

    const deviceBan = banStore.get(deviceId);
    const ipBan = banStore.get(ipHash);
    const activeBan = deviceBan || ipBan;
    if (activeBan) {
      return res.status(403).json({
        success: false,
        error: 'BANNED',
        message: activeBan.expiresAt
          ? `Access suspended until ${new Date(activeBan.expiresAt).toLocaleString()}. Reason: ${activeBan.reason}`
          : `Access permanently suspended. Reason: ${activeBan.reason}`,
      });
    }

    const turnstileOk = await verifyTurnstile(parsed.data.turnstileToken, rawIp);
    if (!turnstileOk) {
      return res.status(403).json({
        success: false,
        error: 'TURNSTILE_FAILED',
        message: 'Human verification failed. Please try again.',
      });
    }

    let cleanNickname: string | undefined;
    if (parsed.data.nickname) {
      const sanitized = sanitizeText(parsed.data.nickname).slice(0, 24);
      if (sanitized && moderateMessage(sanitized).allowed) {
        cleanNickname = sanitized;
      }
    }

    const issued = createAnonymousSession({
      deviceId,
      pseudonym: cleanNickname,
      avatarColor: parsed.data.avatarColor,
      avatarEmoji: parsed.data.avatar,
    });

    res.cookie('chumma_device', signCookiePayload(deviceId), {
      httpOnly: true,
      sameSite: IS_PROD ? 'none' : 'lax',
      secure: IS_PROD,
      maxAge: 30 * 24 * 60 * 60 * 1000,
    });

    res.cookie('chumma_session', signCookiePayload(issued.sessionToken), {
      httpOnly: true,
      sameSite: IS_PROD ? 'none' : 'lax',
      secure: IS_PROD,
      maxAge: 24 * 60 * 60 * 1000,
    });

    return res.json({
      success: true,
      data: {
        sessionToken: issued.sessionToken,
        deviceId,
        pseudonym: issued.pseudonym,
        avatarColor: issued.avatarColor,
        avatarEmoji: issued.avatarEmoji,
        pinSeed: issued.pinSeed,
      },
    });
  });

  // Constant-time Admin Token Middleware
  function requireAdminToken(req: Request, res: Response, next: NextFunction) {
    const configuredToken = process.env.ADMIN_TOKEN;
    if (!configuredToken || configuredToken.length < 8) {
      return res.status(401).json({ success: false, error: 'UNAUTHORIZED' });
    }

    const headerToken =
      (req.headers['x-admin-token'] as string | undefined) ||
      (req.headers.authorization?.startsWith('Bearer ')
        ? req.headers.authorization.slice(7)
        : undefined);

    if (!headerToken) {
      return res.status(401).json({ success: false, error: 'UNAUTHORIZED' });
    }

    const a = Buffer.from(configuredToken, 'utf8');
    const b = Buffer.from(headerToken, 'utf8');
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
      return res.status(401).json({ success: false, error: 'UNAUTHORIZED' });
    }

    next();
  }

  app.get('/api/admin/reports', requireAdminToken, (_req: Request, res: Response) => {
    res.json({
      success: true,
      reports: matchmaker.getReports(),
    });
  });

  // ==========================================
  // SOCKET.IO AUTHENTICATION & IP LIMIT
  // ==========================================
  io.use((socket, next) => {
    const cookies = parseCookieHeader(socket.handshake.headers.cookie);
    const cookieToken = verifySignedCookie(cookies.chumma_session);
    const authToken =
      typeof socket.handshake.auth?.sessionToken === 'string'
        ? socket.handshake.auth.sessionToken
        : undefined;

    const token = cookieToken || authToken;
    if (!token) {
      return next(new Error('AUTH_REQUIRED'));
    }

    const issued = getIssuedSession(token);
    if (!issued) {
      return next(new Error('INVALID_SESSION'));
    }

    const rawIp = socket.handshake.address || 'unknown';
    const ipHash = hashIdentifier(rawIp);

    if (banStore.get(issued.deviceId) || banStore.get(ipHash)) {
      return next(new Error('BANNED'));
    }

    const currentSockets = socketsPerIp.get(ipHash) || 0;
    if (currentSockets >= MAX_SOCKETS_PER_IP) {
      return next(new Error('TOO_MANY_CONNECTIONS'));
    }

    socketsPerIp.set(ipHash, currentSockets + 1);
    socket.data.issuedSession = issued;
    socket.data.ipHash = ipHash;
    next();
  });

  // ==========================================
  // SOCKET.IO EVENT HANDLERS
  // ==========================================
  function validateAndRateLimit<T>(
    socket: Socket,
    event: string,
    schema: z.ZodType<T> | null,
    payload: unknown,
    limit?: { max: number; windowMs: number }
  ): { ok: true; data: T } | { ok: false } {
    if (limit && !socketRateLimiter.allow(socket.id, event, limit.max, limit.windowMs)) {
      socket.emit('moderation-warning', {
        message: 'You are sending actions too quickly. Please slow down.',
        category: 'cooldown',
      });
      return { ok: false };
    }

    if (!schema) {
      return { ok: true, data: undefined as T };
    }

    const parsed = schema.safeParse(payload);
    if (!parsed.success) {
      const strike = matchmaker.registerInvalidPayload(socket.id);
      if (strike.cooldownSeconds > 0) {
        socket.emit('moderation-warning', {
          message: `Repeated invalid payloads detected. Cooldown active for ${strike.cooldownSeconds}s.`,
          cooldownSeconds: strike.cooldownSeconds,
        });
      }
      return { ok: false };
    }

    return { ok: true, data: parsed.data };
  }

  io.on('connection', (socket: Socket) => {
    const issued = socket.data.issuedSession as NonNullable<ReturnType<typeof getIssuedSession>>;
    const ipHash = socket.data.ipHash as string;

    matchmaker.registerSession(
      socket.id,
      issued.sessionToken,
      issued.deviceId,
      ipHash,
      issued.pinSeed,
      issued.pseudonym,
      issued.avatarColor,
      issued.avatarEmoji,
      'Chumma Lounge'
    );

    socket.emit('auth-success', {
      socketId: socket.id,
      stats: matchmaker.getStats(),
      pins: matchmaker.getPresencePins(),
    });

    socket.on('auth', (payload: unknown) => {
      const res = validateAndRateLimit(socket, 'auth', updateProfileSchema, payload, {
        max: 5,
        windowMs: 10_000,
      });
      if (!res.ok) return;

      const session = matchmaker.getSession(socket.id);
      if (!session) return;

      if (res.data.pseudonym) {
        const cleanName = sanitizeText(res.data.pseudonym).slice(0, 24);
        if (cleanName && moderateMessage(cleanName).allowed) {
          session.pseudonym = cleanName;
        }
      }
      if (res.data.avatarColor) session.avatarColor = res.data.avatarColor;
      if (res.data.avatarEmoji) session.avatarEmoji = res.data.avatarEmoji;

      socket.emit('auth-success', {
        socketId: socket.id,
        stats: matchmaker.getStats(),
        pins: matchmaker.getPresencePins(),
      });
    });

    socket.on('join-queue', (payload?: unknown) => {
      const res = validateAndRateLimit(socket, 'join-queue', joinQueueSchema, payload, {
        max: 6,
        windowMs: 10_000,
      });
      if (!res.ok) return;
      matchmaker.joinQueue(socket.id, res.data?.zone);
    });

    socket.on('leave-queue', () => {
      matchmaker.removeFromQueue(socket.id);
      socket.emit('queue-left');
    });

    // Chat Messaging (max 5 per 5s) with optional ack callback
    socket.on('message-send', async (payload: unknown, ack?: (res: { ok: boolean; id?: string }) => void) => {
      const res = validateAndRateLimit(socket, 'message-send', messageSendSchema, payload, {
        max: 5,
        windowMs: 5_000,
      });
      if (!res.ok) {
        if (typeof ack === 'function') ack({ ok: false });
        return;
      }

      const session = matchmaker.getSession(socket.id);
      if (!session || !session.currentRoomId || !session.partnerSocketId) {
        socket.emit('message-error', { message: 'You are not currently in an active chat room.' });
        if (typeof ack === 'function') ack({ ok: false });
        return;
      }

      if (session.cooldownUntil && session.cooldownUntil > Date.now()) {
        const remainingSeconds = Math.ceil((session.cooldownUntil - Date.now()) / 1000);
        socket.emit('moderation-warning', {
          message: `Cooldown active: messaging paused for ${remainingSeconds}s.`,
          cooldownSeconds: remainingSeconds,
        });
        if (typeof ack === 'function') ack({ ok: false });
        return;
      }

      const cleanText = sanitizeText(res.data.text);
      const modResult = await moderateMessageWithContext(
        cleanText,
        session.currentRoomId,
        session.deviceId
      );

      if (!modResult.allowed) {
        if (typeof ack === 'function') ack({ ok: false });
        if (
          modResult.severity >= 3 ||
          modResult.involvesMinors ||
          modResult.category === 'sexual' ||
          modResult.category === 'solicitation'
        ) {
          gameEngine.cleanupRoom(session.currentRoomId);
          matchmaker.handleSeriousOffense(
            socket.id,
            modResult.category || 'sexual',
            modResult.severity || 3,
            Boolean(modResult.involvesMinors),
            modResult.reason || 'Explicit or solicitation content'
          );
          return;
        }

        const infraction = matchmaker.registerInfraction(socket.id);
        socket.emit('moderation-warning', {
          message:
            modResult.reason ||
            'Message blocked: Sharing demographic identifiers, gender, or personal contact info is prohibited.',
          category: modResult.category,
          infractionCount: infraction.count,
          cooldownSeconds: infraction.cooldownSeconds,
        });
        return;
      }

      const messagePayload: ChatMessage = {
        id: `msg_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`,
        senderPseudonym: session.pseudonym,
        senderColor: session.avatarColor,
        senderEmoji: session.avatarEmoji,
        text: cleanText,
        timestamp: Date.now(),
      };

      matchmaker.recordRoomMessage(session.currentRoomId, messagePayload);

      const partnerSocket = io.sockets.sockets.get(session.partnerSocketId);
      if (partnerSocket) {
        partnerSocket.emit('message-received', messagePayload);
      }

      socket.emit('message-sent', {
        ...messagePayload,
        isSelf: true,
      });

      if (typeof ack === 'function') ack({ ok: true, id: messagePayload.id });
    });

    socket.on('message_reaction', (payload: unknown) => {
      const res = validateAndRateLimit(socket, 'message_reaction', messageReactionSchema, payload, {
        max: 15,
        windowMs: 5_000,
      });
      if (!res.ok) return;

      const session = matchmaker.getSession(socket.id);
      if (!session || !session.currentRoomId) return;

      io.to(session.currentRoomId).emit('message_reaction', {
        messageId: res.data.messageId,
        emoji: res.data.emoji,
        byPseudonym: session.pseudonym,
      });
    });

    socket.on('typing', (payload: unknown) => {
      const res = validateAndRateLimit(socket, 'typing', typingSchema, payload, {
        max: 15,
        windowMs: 5_000,
      });
      if (!res.ok) return;

      const session = matchmaker.getSession(socket.id);
      if (session && session.partnerSocketId) {
        const partnerSocket = io.sockets.sockets.get(session.partnerSocketId);
        if (partnerSocket) {
          partnerSocket.emit('partner-typing', { isTyping: res.data.isTyping });
        }
      }
    });

    socket.on('skip-partner', () => {
      if (!socketRateLimiter.allow(socket.id, 'skip-partner', 5, 10_000)) return;
      const session = matchmaker.getSession(socket.id);
      if (session?.currentRoomId) gameEngine.cleanupRoom(session.currentRoomId);
      matchmaker.skipPartner(socket.id);
    });

    socket.on('report-block', (payload?: unknown) => {
      const res = validateAndRateLimit(socket, 'report-block', reportBlockSchema, payload, {
        max: 5,
        windowMs: 30_000,
      });
      if (!res.ok) return;

      const session = matchmaker.getSession(socket.id);
      if (session?.currentRoomId) gameEngine.cleanupRoom(session.currentRoomId);
      matchmaker.reportAndBlock(socket.id, res.data?.reason || 'Inappropriate behavior');
    });

    socket.on('leave-chat', () => {
      const session = matchmaker.getSession(socket.id);
      if (session?.currentRoomId) gameEngine.cleanupRoom(session.currentRoomId);
      matchmaker.leaveRoom(socket.id, 'Your partner left. This chat has ended.');
    });

    socket.on('uncomfortable_leave', () => {
      const session = matchmaker.getSession(socket.id);
      if (session?.currentRoomId) gameEngine.cleanupRoom(session.currentRoomId);
      matchmaker.leaveRoom(socket.id, 'Your partner left. This chat has ended.');
    });

    socket.on('challenge_game', (payload: unknown) => {
      const res = validateAndRateLimit(socket, 'challenge_game', challengeGameSchema, payload, {
        max: 5,
        windowMs: 10_000,
      });
      if (!res.ok) return;
      gameEngine.handleChallenge(socket, res.data.gameType);
    });

    socket.on('accept_game', (payload: unknown) => {
      const res = validateAndRateLimit(socket, 'accept_game', acceptGameSchema, payload, {
        max: 5,
        windowMs: 10_000,
      });
      if (!res.ok) return;
      gameEngine.handleAccept(socket, res.data.gameType);
    });

    socket.on('decline_game', () => {
      gameEngine.handleDecline(socket);
    });

    socket.on('game_move', (payload: unknown) => {
      const res = validateAndRateLimit(socket, 'game_move', gameMoveSchema, payload, {
        max: 10,
        windowMs: 5_000,
      });
      if (!res.ok) return;
      gameEngine.handleConnect4Move(socket, res.data.col);
    });

    socket.on('game_action', (payload: unknown) => {
      const res = validateAndRateLimit(socket, 'game_action', gameActionSchema, payload, {
        max: 40,
        windowMs: 5_000,
      });
      if (!res.ok) return;
      gameEngine.handleModuleAction(socket, res.data.gameType, res.data.payload);
    });

    socket.on('sync_canvas_stroke', (payload: unknown) => {
      const res = validateAndRateLimit(socket, 'sync_canvas_stroke', canvasStrokeSchema, payload, {
        max: 120,
        windowMs: 2_000,
      });
      if (!res.ok) return;
      gameEngine.handleCanvasStroke(socket, res.data);
    });

    socket.on('clear_canvas', () => {
      if (!socketRateLimiter.allow(socket.id, 'clear_canvas', 5, 5_000)) return;
      gameEngine.handleClearCanvas(socket);
    });

    socket.on('guess_doodle', (payload: unknown) => {
      const res = validateAndRateLimit(socket, 'guess_doodle', guessDoodleSchema, payload, {
        max: 10,
        windowMs: 5_000,
      });
      if (!res.ok) return;
      gameEngine.handleDoodleGuess(socket, res.data.guess);
    });

    socket.on('trigger_soundboard', (payload: unknown) => {
      const res = validateAndRateLimit(socket, 'trigger_soundboard', triggerSoundboardSchema, payload, {
        max: 3,
        windowMs: 4_000,
      });
      if (!res.ok) return;
      gameEngine.handleSoundboard(socket, res.data.soundId);
    });

    socket.on('end_game', () => {
      gameEngine.handleEndGame(socket);
    });

    socket.on('send_icebreaker', (payload: unknown) => {
      const res = validateAndRateLimit(socket, 'send_icebreaker', sendIcebreakerSchema, payload, {
        max: 5,
        windowMs: 10_000,
      });
      if (!res.ok) return;

      const session = matchmaker.getSession(socket.id);
      if (!session || !session.currentRoomId || !session.partnerSocketId) return;

      const cleanQuestion = sanitizeText(res.data.question);
      const messagePayload: ChatMessage = {
        id: `ice_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
        senderPseudonym: session.pseudonym,
        senderColor: session.avatarColor,
        text: `Icebreaker: ${cleanQuestion}`,
        timestamp: Date.now(),
        isIcebreaker: true,
      };

      const partnerSocket = io.sockets.sockets.get(session.partnerSocketId);
      if (partnerSocket) {
        partnerSocket.emit('message-received', messagePayload);
      }
      socket.emit('message-sent', {
        ...messagePayload,
        isSelf: true,
      });
    });

    socket.on('disconnect', () => {
      const count = socketsPerIp.get(ipHash) || 1;
      if (count <= 1) socketsPerIp.delete(ipHash);
      else socketsPerIp.set(ipHash, count - 1);

      const session = matchmaker.getSession(socket.id);
      if (session?.currentRoomId) gameEngine.cleanupRoom(session.currentRoomId);
      socketRateLimiter.clearSocket(socket.id);
      matchmaker.removeSession(socket.id);
    });
  });

  // Serve static frontend build if present
  const __filename = fileURLToPath(import.meta.url);
  const __dirname = path.dirname(__filename);
  const clientDistPath = path.resolve(__dirname, '../../client/dist');

  if (fs.existsSync(clientDistPath)) {
    app.use(express.static(clientDistPath));
    app.get('*', (req: Request, res: Response, next: NextFunction) => {
      if (req.path.startsWith('/api') || req.path.startsWith('/socket.io')) {
        return next();
      }
      res.sendFile(path.join(clientDistPath, 'index.html'));
    });
  }

  return { app, server, io, matchmaker, gameEngine };
}

const isMainModule =
  process.argv[1] &&
  path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url));

if (isMainModule) {
  const { server } = createCampusServer();
  server.listen(PORT, () => {
    console.log(`=======================================================`);
    console.log(`Chumma Chat Server running on port ${PORT}`);
    console.log(`Environment: ${IS_PROD ? 'production' : 'development'}`);
    console.log(`=======================================================`);
  });
}
