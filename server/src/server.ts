import express from 'express';
import http from 'http';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { Server, Socket } from 'socket.io';
import cors from 'cors';
import dotenv from 'dotenv';
import { validateCollegeEmail, createAnonymousSession, ALLOWED_DOMAIN } from './auth.js';
import { sanitizeText, moderateMessage } from './moderation.js';
import { Matchmaker } from './matchmaker.js';
import { GameEngine } from './socketGameHandlers.js';
import { ChatMessage } from './types.js';

dotenv.config();

const PORT = process.env.PORT || 4000;
const CLIENT_URL = process.env.CLIENT_URL || 'http://localhost:5173';

const app = express();
const server = http.createServer(app);

// Configure CORS
app.use(cors({
  origin: '*', // For dev flexibility, can be locked down via env
  methods: ['GET', 'POST']
}));
app.use(express.json());

// Initialize Socket.IO
const io = new Server(server, {
  cors: {
    origin: '*',
    methods: ['GET', 'POST']
  }
});

const matchmaker = new Matchmaker(io);
const gameEngine = new GameEngine(io, matchmaker);

// ==========================================
// REST ENDPOINTS
// ==========================================

// Health and domain info
app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    allowedDomain: ALLOWED_DOMAIN,
    stats: matchmaker.getStats(),
    timestamp: Date.now()
  });
});

/**
 * Strict Institutional Domain Authentication Endpoint
 * Checks whether the email belongs strictly to @ALLOWED_DOMAIN (e.g. gecidukki.ac.in).
 * Produces an ephemeral session token with zero PII exposure.
 */
app.post('/api/auth/verify', (req, res) => {
  const { email } = req.body;

  if (!email) {
    return res.status(400).json({
      success: false,
      message: 'Email address is required.'
    });
  }

  const validation = validateCollegeEmail(email);

  if (!validation.valid) {
    return res.status(403).json({
      success: false,
      error: 'DOMAIN_REJECTED',
      message: validation.error || `Access Denied: Only institutional accounts from @${ALLOWED_DOMAIN} are authorized.`
    });
  }

  // Create zero-PII session (student's real email is NEVER returned to client or peers)
  const sessionData = createAnonymousSession(email);

  res.json({
    success: true,
    data: {
      sessionToken: sessionData.sessionToken,
      pseudonym: sessionData.pseudonym,
      avatarColor: sessionData.avatarColor,
      allowedDomain: sessionData.domain
    }
  });
});

// Admin reports endpoint (for campus community moderation)
app.get('/api/admin/reports', (req, res) => {
  res.json({
    success: true,
    reports: matchmaker.getReports()
  });
});

// ==========================================
// SOCKET.IO EVENT HANDLERS
// ==========================================

io.on('connection', (socket: Socket) => {
  // 1. Initial Handshake / Auth registration
  socket.on('auth', (payload: { sessionToken: string; pseudonym: string; avatarColor: string; zone?: string }) => {
    const { sessionToken, pseudonym, avatarColor, zone } = payload;
    if (!sessionToken || !pseudonym) {
      socket.emit('auth-error', { message: 'Invalid session credentials.' });
      return;
    }

    matchmaker.registerSession(socket.id, sessionToken, pseudonym, avatarColor || '#ef4444', zone || 'Campus Quad');
    socket.emit('auth-success', {
      socketId: socket.id,
      stats: matchmaker.getStats()
    });
  });

  // 2. Matchmaking Queue events
  socket.on('join-queue', (payload?: { zone?: string }) => {
    matchmaker.joinQueue(socket.id, payload?.zone);
  });

  socket.on('leave-queue', () => {
    matchmaker.removeFromQueue(socket.id);
    socket.emit('queue-left');
  });

  // 3. Chat Messaging with Real-Time Moderation Filter
  socket.on('message-send', (payload: { text: string }) => {
    const session = matchmaker.getSession(socket.id);
    if (!session || !session.currentRoomId || !session.partnerSocketId) {
      socket.emit('message-error', { message: 'You are not currently in an active chat room.' });
      return;
    }

    // Check if user is on cooldown
    if (session.cooldownUntil && session.cooldownUntil > Date.now()) {
      const remainingSeconds = Math.ceil((session.cooldownUntil - Date.now()) / 1000);
      socket.emit('moderation-warning', {
        message: `Cooldown active: sharing disabled for ${remainingSeconds}s due to community filter infractions.`,
        cooldownSeconds: remainingSeconds
      });
      return;
    }

    const rawText = payload.text || '';
    const cleanText = sanitizeText(rawText);

    // Apply strict moderation filter
    const modResult = moderateMessage(cleanText);

    if (!modResult.allowed) {
      // 1. Drop message instantly before broadcasting
      // 2. Register infraction and calculate cooldown
      const infraction = matchmaker.registerInfraction(socket.id);

      socket.emit('moderation-warning', {
        message: modResult.reason || 'Message blocked: Sharing demographic identifiers, gender, or personal contact info is strictly prohibited.',
        category: modResult.category,
        infractionCount: infraction.count,
        cooldownSeconds: infraction.cooldownSeconds
      });
      return;
    }

    // Message is clean: construct message payload and emit to room
    const messagePayload: ChatMessage = {
      id: `msg_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`,
      senderPseudonym: session.pseudonym,
      senderColor: session.avatarColor,
      text: cleanText,
      timestamp: Date.now()
    };

    // Emit to partner in room
    const partnerSocket = io.sockets.sockets.get(session.partnerSocketId);
    if (partnerSocket) {
      partnerSocket.emit('message-received', messagePayload);
    }

    // Acknowledge back to sender
    socket.emit('message-sent', {
      ...messagePayload,
      isSelf: true
    });
  });

  // 4. Typing Indicator
  socket.on('typing', (payload: { isTyping: boolean }) => {
    const session = matchmaker.getSession(socket.id);
    if (session && session.partnerSocketId) {
      const partnerSocket = io.sockets.sockets.get(session.partnerSocketId);
      if (partnerSocket) {
        partnerSocket.emit('partner-typing', { isTyping: payload.isTyping });
      }
    }
  });

  // 5. Skip Stranger
  socket.on('skip-partner', () => {
    const session = matchmaker.getSession(socket.id);
    if (session?.currentRoomId) gameEngine.cleanupRoom(session.currentRoomId);
    matchmaker.skipPartner(socket.id);
  });

  // 6. Report & Block
  socket.on('report-block', (payload: { reason?: string }) => {
    const session = matchmaker.getSession(socket.id);
    if (session?.currentRoomId) gameEngine.cleanupRoom(session.currentRoomId);
    matchmaker.reportAndBlock(socket.id, payload?.reason || 'Inappropriate behavior');
  });

  // 7. Manual Leave Chat
  socket.on('leave-chat', () => {
    const session = matchmaker.getSession(socket.id);
    if (session?.currentRoomId) gameEngine.cleanupRoom(session.currentRoomId);
    matchmaker.leaveRoom(socket.id, 'You left the chat.');
  });

  // --- MINI-GAMES & ENTERTAINMENT HANDLERS ---
  socket.on('challenge_game', (payload: { gameType: 'doodle' | 'connect4' }) => {
    gameEngine.handleChallenge(socket, payload.gameType);
  });

  socket.on('accept_game', (payload: { gameType: 'doodle' | 'connect4' }) => {
    gameEngine.handleAccept(socket, payload.gameType);
  });

  socket.on('decline_game', () => {
    gameEngine.handleDecline(socket);
  });

  socket.on('game_move', (payload: { col: number }) => {
    gameEngine.handleConnect4Move(socket, payload.col);
  });

  socket.on('sync_canvas_stroke', (strokeData: any) => {
    gameEngine.handleCanvasStroke(socket, strokeData);
  });

  socket.on('clear_canvas', () => {
    gameEngine.handleClearCanvas(socket);
  });

  socket.on('guess_doodle', (payload: { guess: string }) => {
    gameEngine.handleDoodleGuess(socket, payload.guess);
  });

  socket.on('trigger_soundboard', (payload: { soundId: string }) => {
    gameEngine.handleSoundboard(socket, payload.soundId);
  });

  socket.on('end_game', () => {
    gameEngine.handleEndGame(socket);
  });

  socket.on('send_icebreaker', (payload: { question: string }) => {
    const session = matchmaker.getSession(socket.id);
    if (!session || !session.currentRoomId || !session.partnerSocketId) return;

    const messagePayload: ChatMessage = {
      id: `ice_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
      senderPseudonym: session.pseudonym,
      senderColor: session.avatarColor,
      text: `🧊 Icebreaker: ${payload.question}`,
      timestamp: Date.now(),
      isIcebreaker: true
    };

    const partnerSocket = io.sockets.sockets.get(session.partnerSocketId);
    if (partnerSocket) {
      partnerSocket.emit('message-received', messagePayload);
    }
    socket.emit('message-sent', {
      ...messagePayload,
      isSelf: true
    });
  });

  // 8. Disconnect Cleanup
  socket.on('disconnect', () => {
    const session = matchmaker.getSession(socket.id);
    if (session?.currentRoomId) gameEngine.cleanupRoom(session.currentRoomId);
    matchmaker.removeSession(socket.id);
  });
});

// Serve static frontend build if present
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const clientDistPath = path.resolve(__dirname, '../../client/dist');

if (fs.existsSync(clientDistPath)) {
  app.use(express.static(clientDistPath));
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api') || req.path.startsWith('/socket.io')) {
      return next();
    }
    res.sendFile(path.join(clientDistPath, 'index.html'));
  });
}

server.listen(PORT, () => {
  console.log(`=======================================================`);
  console.log(`🚀 Campus Chat Server running on port ${PORT}`);
  console.log(`🎓 Institutional Domain Restriction: @${ALLOWED_DOMAIN}`);
  console.log(`🔒 True Anonymity & Real-Time Moderation: ACTIVE`);
  console.log(`=======================================================`);
});
