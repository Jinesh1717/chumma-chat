import express, { Request, Response, NextFunction } from 'express';
import http from 'http';
import path from 'path';
import fs from 'fs';
import crypto from 'crypto';
import { fileURLToPath } from 'url';
import { Server, Socket } from 'socket.io';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import dotenv from 'dotenv';
import { z } from 'zod';
import {
  ALLOWED_DOMAIN,
  requestOtp,
  verifyOtp,
  issueDevSession,
  getIssuedSession,
} from './auth.js';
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
  updateProfileSchema,
  SocketRateLimiter,
} from './validation.js';

dotenv.config();

const PORT = Number(process.env.PORT || 4000);
const IS_PROD = process.env.NODE_ENV === 'production';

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

export function createCampusServer() {
  const app = express();
  const server = http.createServer(app);

  // Trust proxy for Render / reverse proxies
  app.set('trust proxy', 1);

  // Security headers
  app.use(
    helmet({
      contentSecurityPolicy: false, // Allow Vite / Web Audio / inline styles as needed
    })
  );

  // Strict CORS allowlist
  const allowedOrigins = getAllowedOrigins();
  const corsOptions: cors.CorsOptions = {
    origin: (origin, callback) => {
      // Allow same-origin / non-browser requests (no Origin header)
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
  app.use(express.json({ limit: '16kb' }));

  const io = new Server(server, {
    cors: corsOptions,
  });

  const matchmaker = new Matchmaker(io);
  const gameEngine = new GameEngine(io, matchmaker);
  const socketRateLimiter = new SocketRateLimiter();

  // ==========================================
  // RATE LIMITERS (REST)
  // ==========================================
  const otpRequestLimiter = rateLimit({
    windowMs: 10 * 60 * 1000,
    max: 10,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
      success: false,
      error: 'RATE_LIMITED',
      message: 'Too many OTP requests from this IP. Please try again later.',
    },
  });

  const otpVerifyLimiter = rateLimit({
    windowMs: 10 * 60 * 1000,
    max: 20,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
      success: false,
      error: 'RATE_LIMITED',
      message: 'Too many verification attempts from this IP. Please try again later.',
    },
  });

  // ==========================================
  // REST ENDPOINTS
  // ==========================================
  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({
      status: 'ok',
      allowedDomain: ALLOWED_DOMAIN,
      stats: matchmaker.getStats(),
      timestamp: Date.now(),
    });
  });

  const requestOtpBodySchema = z.object({
    email: z.string().email().max(254),
  });

  app.post('/api/auth/request-otp', otpRequestLimiter, async (req: Request, res: Response) => {
    const parsed = requestOtpBodySchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        success: false,
        error: 'INVALID_INPUT',
        message: 'A valid email address is required.',
      });
    }

    try {
      const result = await requestOtp(parsed.data.email);
      return res.status(result.status).json({
        success: result.ok,
        error: result.error,
        message: result.message,
      });
    } catch {
      return res.status(500).json({
        success: false,
        error: 'OTP_DELIVERY_FAILED',
        message: 'Failed to send verification code. Please try again later.',
      });
    }
  });

  const verifyOtpBodySchema = z.object({
    email: z.string().email().max(254),
    code: z.string().regex(/^\d{6}$/),
  });

  app.post('/api/auth/verify-otp', otpVerifyLimiter, (req: Request, res: Response) => {
    const parsed = verifyOtpBodySchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        success: false,
        error: 'INVALID_INPUT',
        message: 'Valid email and 6-digit verification code are required.',
      });
    }

    const result = verifyOtp(parsed.data.email, parsed.data.code);
    if (!result.ok) {
      return res.status(result.status).json({
        success: false,
        error: result.error,
        message: result.message,
      });
    }

    return res.json({
      success: true,
      data: result.data,
    });
  });

  // Dev-only quick login (strictly disabled in production)
  if (!IS_PROD) {
    app.post('/api/auth/dev-verify', (req: Request, res: Response) => {
      const parsed = requestOtpBodySchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({
          success: false,
          message: 'Valid email is required.',
        });
      }

      const result = issueDevSession(parsed.data.email);
      if (!result.ok) {
        return res.status(result.status).json({
          success: false,
          error: result.error,
          message: result.message,
        });
      }

      return res.json({
        success: true,
        data: result.data,
      });
    });
  }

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
  // SOCKET.IO AUTHENTICATION MIDDLEWARE
  // ==========================================
  io.use((socket, next) => {
    const token = socket.handshake.auth?.sessionToken;
    if (!token || typeof token !== 'string') {
      return next(new Error('AUTH_REQUIRED'));
    }

    const issued = getIssuedSession(token);
    if (!issued) {
      return next(new Error('INVALID_SESSION'));
    }

    socket.data.issuedSession = issued;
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

    // Register authenticated session immediately on connection
    matchmaker.registerSession(
      socket.id,
      issued.sessionToken,
      issued.emailHash,
      issued.pseudonym,
      issued.avatarColor,
      undefined,
      'Campus Lounge'
    );

    socket.emit('auth-success', {
      socketId: socket.id,
      stats: matchmaker.getStats(),
    });

    // Optional profile customization (pseudonym/avatar chosen on landing step 2)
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
      });
    });

    // Matchmaking Queue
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

    // Chat Messaging (max 5 per 5s)
    socket.on('message-send', async (payload: unknown) => {
      const res = validateAndRateLimit(socket, 'message-send', messageSendSchema, payload, {
        max: 5,
        windowMs: 5_000,
      });
      if (!res.ok) return;

      const session = matchmaker.getSession(socket.id);
      if (!session || !session.currentRoomId || !session.partnerSocketId) {
        socket.emit('message-error', { message: 'You are not currently in an active chat room.' });
        return;
      }

      if (session.cooldownUntil && session.cooldownUntil > Date.now()) {
        const remainingSeconds = Math.ceil((session.cooldownUntil - Date.now()) / 1000);
        socket.emit('moderation-warning', {
          message: `Cooldown active: messaging paused for ${remainingSeconds}s.`,
          cooldownSeconds: remainingSeconds,
        });
        return;
      }

      const cleanText = sanitizeText(res.data.text);
      const modResult = await moderateMessageWithContext(
        cleanText,
        session.currentRoomId,
        session.emailHash
      );

      if (!modResult.allowed) {
        // Explicit / solicitation / minor-related -> immediate chat termination + 24h or permanent ban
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

        // Mild / repeat -> warning + strike ladder (30s then 10 min)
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
    });

    // Typing indicator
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

    // Skip Partner
    socket.on('skip-partner', () => {
      if (!socketRateLimiter.allow(socket.id, 'skip-partner', 5, 10_000)) return;
      const session = matchmaker.getSession(socket.id);
      if (session?.currentRoomId) gameEngine.cleanupRoom(session.currentRoomId);
      matchmaker.skipPartner(socket.id);
    });

    // Report & Block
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

    // Leave Chat
    socket.on('leave-chat', () => {
      const session = matchmaker.getSession(socket.id);
      if (session?.currentRoomId) gameEngine.cleanupRoom(session.currentRoomId);
      matchmaker.leaveRoom(socket.id, 'Your partner left. This chat has ended.');
    });

    // "I'm uncomfortable" — ends chat immediately without penalty
    socket.on('uncomfortable_leave', () => {
      const session = matchmaker.getSession(socket.id);
      if (session?.currentRoomId) gameEngine.cleanupRoom(session.currentRoomId);
      matchmaker.leaveRoom(socket.id, 'Your partner left. This chat has ended.');
    });

    // Mini-games & Soundboard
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

// Start server when run directly
const isMainModule =
  process.argv[1] &&
  path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url));

if (isMainModule) {
  const { server } = createCampusServer();
  server.listen(PORT, () => {
    console.log(`=======================================================`);
    console.log(`Campus Lounge Server running on port ${PORT}`);
    console.log(`Institutional Domain Restriction: @${ALLOWED_DOMAIN}`);
    console.log(`Environment: ${IS_PROD ? 'production' : 'development'}`);
    console.log(`=======================================================`);
  });
}
