import { Server } from 'socket.io';
import { v4 as uuidv4 } from 'uuid';
import { UserSession, QueueStatus, ChatMessage } from './types.js';
import { generatePseudonym } from './session.js';
import { banStore } from './bans.js';
import { contextTracker } from './moderation/context.js';

const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;
const TWENTY_FOUR_HOURS_MS = 24 * 60 * 60 * 1000;

export interface ModeratorReport {
  id: string;
  reporterPseudonym: string;
  reportedPseudonym: string;
  reportedSessionToken: string;
  category: string;
  severity: number;
  reason: string;
  recentMessages: Array<{ senderPseudonym: string; text: string; timestamp: number }>;
  timestamp: number;
  expiresAt: number;
}

export class Matchmaker {
  private io: Server;
  private sessions: Map<string, UserSession> = new Map(); // socketId -> UserSession
  private tokenToBlockedPairs: Map<string, Set<string>> = new Map(); // deviceId -> Set of blocked deviceIds
  private waitingQueue: string[] = []; // Array of socketIds waiting for a match
  private activeRooms: Map<string, { user1: string; user2: string; startedAt: number }> = new Map();
  private roomTranscripts: Map<string, Array<{ senderPseudonym: string; text: string; timestamp: number }>> = new Map();
  private seriousOffenses: Map<string, number> = new Map(); // deviceId -> count
  private shadowBannedDevices: Set<string> = new Set();
  private cooldownEscalations: Map<string, number> = new Map(); // deviceId -> number of cooldowns triggered
  private reportsLog: ModeratorReport[] = [];

  constructor(io: Server) {
    this.io = io;
  }

  public registerSession(
    socketId: string,
    sessionToken: string,
    deviceId: string,
    ipHash: string,
    pinSeed: number,
    pseudonym: string,
    avatarColor: string,
    avatarEmoji?: string,
    zone: string = 'Chumma Lounge'
  ): UserSession {
    const existingBlocked = this.tokenToBlockedPairs.get(deviceId) || new Set<string>();
    const shadowBanned = this.shadowBannedDevices.has(deviceId);

    const session: UserSession = {
      socketId,
      sessionToken,
      deviceId,
      ipHash,
      pinSeed,
      pseudonym,
      avatarColor,
      avatarEmoji,
      zone,
      inQueue: false,
      currentRoomId: null,
      partnerSocketId: null,
      infractionCount: 0,
      invalidPayloadCount: 0,
      cooldownUntil: null,
      shadowBanned,
      blockedUserIds: existingBlocked,
      createdAt: Date.now()
    };

    this.sessions.set(socketId, session);
    this.broadcastStats();
    return session;
  }

  public registerInvalidPayload(socketId: string): { count: number; cooldownSeconds: number } {
    const session = this.sessions.get(socketId);
    if (!session) return { count: 0, cooldownSeconds: 0 };
    session.invalidPayloadCount += 1;
    if (session.invalidPayloadCount >= 5) {
      session.invalidPayloadCount = 0;
      return this.registerInfraction(socketId);
    }
    return { count: session.invalidPayloadCount, cooldownSeconds: 0 };
  }

  public getSession(socketId: string): UserSession | undefined {
    return this.sessions.get(socketId);
  }

  public removeSession(socketId: string): void {
    const session = this.sessions.get(socketId);
    if (!session) return;

    // Save blocked list back to map keyed by deviceId
    this.tokenToBlockedPairs.set(session.deviceId, session.blockedUserIds);

    // If waiting in queue, remove
    this.removeFromQueue(socketId);

    // If currently in a room, inform partner
    if (session.currentRoomId && session.partnerSocketId) {
      const partnerSocket = this.io.sockets.sockets.get(session.partnerSocketId);
      if (partnerSocket) {
        partnerSocket.emit('partner-disconnected', {
          reason: 'Your peer has driven away or disconnected.'
        });
        const partnerSession = this.sessions.get(session.partnerSocketId);
        if (partnerSession) {
          partnerSession.currentRoomId = null;
          partnerSession.partnerSocketId = null;
        }
      }
      this.activeRooms.delete(session.currentRoomId);
    }

    this.sessions.delete(socketId);
    this.broadcastStats();
  }

  public joinQueue(socketId: string, zone?: string): boolean {
    const session = this.sessions.get(socketId);
    if (!session) return false;

    // Check if user is in cooldown
    if (session.cooldownUntil && session.cooldownUntil > Date.now()) {
      const remainingSeconds = Math.ceil((session.cooldownUntil - Date.now()) / 1000);
      const socket = this.io.sockets.sockets.get(socketId);
      if (socket) {
        socket.emit('moderation-warning', {
          message: `You are temporarily on cooldown. Please wait ${remainingSeconds}s before re-entering matchmaking.`,
          cooldownSeconds: remainingSeconds
        });
      }
      return false;
    }

    if (zone) session.zone = zone;

    // If already in an active room, cleanly leave it first
    if (session.currentRoomId) {
      this.leaveRoom(socketId, 'Searching for a new peer...');
    }

    // Already in queue?
    if (session.inQueue) return true;

    session.inQueue = true;

    // Attempt to match with an existing user in queue
    const matchIndex = this.findEligiblePartnerIndex(session);

    if (matchIndex !== -1) {
      const partnerSocketId = this.waitingQueue.splice(matchIndex, 1)[0];
      const partnerSession = this.sessions.get(partnerSocketId);

      if (partnerSession) {
        this.createRoom(session, partnerSession);
        return true;
      }
    }

    // No match found yet: append to waiting queue
    this.waitingQueue.push(socketId);
    const socket = this.io.sockets.sockets.get(socketId);
    if (socket) {
      socket.emit('queue-joined', {
        position: this.waitingQueue.length,
        message: 'Looking for an anonymous peer in the campus zone...'
      });
    }

    this.broadcastStats();
    return true;
  }

  private findEligiblePartnerIndex(userSession: UserSession): number {
    for (let i = 0; i < this.waitingQueue.length; i++) {
      const candidateSocketId = this.waitingQueue[i];
      if (candidateSocketId === userSession.socketId) continue;

      const candidate = this.sessions.get(candidateSocketId);
      if (!candidate) continue;

      // Shadow-ban isolation: shadow-banned devices only match with other shadow-banned devices
      if (userSession.shadowBanned !== candidate.shadowBanned) continue;

      // Check blocked list: neither user must have blocked the other
      const userBlockedCandidate = userSession.blockedUserIds.has(candidate.deviceId);
      const candidateBlockedUser = candidate.blockedUserIds.has(userSession.deviceId);

      if (!userBlockedCandidate && !candidateBlockedUser) {
        return i;
      }
    }
    return -1;
  }

  public removeFromQueue(socketId: string): void {
    const index = this.waitingQueue.indexOf(socketId);
    if (index !== -1) {
      this.waitingQueue.splice(index, 1);
    }
    const session = this.sessions.get(socketId);
    if (session) {
      session.inQueue = false;
    }
    this.broadcastStats();
  }

  private createRoom(user1: UserSession, user2: UserSession): void {
    user1.inQueue = false;
    user2.inQueue = false;

    // Generate fresh pseudonyms for this private chat session to preserve true zero-trace anonymity
    const fresh1 = generatePseudonym();
    const fresh2 = generatePseudonym();
    user1.pseudonym = fresh1.pseudonym;
    user1.avatarColor = fresh1.avatarColor;
    user2.pseudonym = fresh2.pseudonym;
    user2.avatarColor = fresh2.avatarColor;

    const roomId = `room_${uuidv4()}`;
    user1.currentRoomId = roomId;
    user1.partnerSocketId = user2.socketId;

    user2.currentRoomId = roomId;
    user2.partnerSocketId = user1.socketId;

    this.activeRooms.set(roomId, {
      user1: user1.socketId,
      user2: user2.socketId,
      startedAt: Date.now()
    });

    const socket1 = this.io.sockets.sockets.get(user1.socketId);
    const socket2 = this.io.sockets.sockets.get(user2.socketId);

    if (socket1) {
      socket1.join(roomId);
      socket1.emit('matched', {
        roomId,
        partnerPseudonym: user2.pseudonym,
        partnerColor: user2.avatarColor,
        partnerEmoji: user2.avatarEmoji,
        partnerZone: user2.zone,
        partnerSeed: user2.pinSeed,
        myPseudonym: user1.pseudonym,
        myColor: user1.avatarColor,
        myEmoji: user1.avatarEmoji,
        mySeed: user1.pinSeed
      });
    }

    if (socket2) {
      socket2.join(roomId);
      socket2.emit('matched', {
        roomId,
        partnerPseudonym: user1.pseudonym,
        partnerColor: user1.avatarColor,
        partnerEmoji: user1.avatarEmoji,
        partnerZone: user1.zone,
        partnerSeed: user1.pinSeed,
        myPseudonym: user2.pseudonym,
        myColor: user2.avatarColor,
        myEmoji: user2.avatarEmoji,
        mySeed: user2.pinSeed
      });
    }

    this.broadcastStats();
  }

  public leaveRoom(socketId: string, reason: string = 'Chat session ended.'): void {
    const session = this.sessions.get(socketId);
    if (!session || !session.currentRoomId) return;

    const roomId = session.currentRoomId;
    const partnerId = session.partnerSocketId;

    if (partnerId) {
      const partnerSession = this.sessions.get(partnerId);
      if (partnerSession) {
        partnerSession.currentRoomId = null;
        partnerSession.partnerSocketId = null;
      }
      const partnerSocket = this.io.sockets.sockets.get(partnerId);
      if (partnerSocket) {
        partnerSocket.leave(roomId);
        partnerSocket.emit('partner-left', { reason });
      }
    }

    const socket = this.io.sockets.sockets.get(socketId);
    if (socket) {
      socket.leave(roomId);
      socket.emit('chat-ended', { reason: 'You left the chat.' });
    }

    session.currentRoomId = null;
    session.partnerSocketId = null;
    this.activeRooms.delete(roomId);
    this.broadcastStats();
  }

  public skipPartner(socketId: string): void {
    const session = this.sessions.get(socketId);
    if (!session || !session.currentRoomId) return;

    const partnerId = session.partnerSocketId;
    this.leaveRoom(socketId, 'Your peer skipped to the next stranger.');

    // Auto-requeue the initiating user immediately
    this.joinQueue(socketId);

    // If partner is still connected, let them know they can match again
    if (partnerId) {
      const partnerSocket = this.io.sockets.sockets.get(partnerId);
      if (partnerSocket) {
        partnerSocket.emit('ready-to-queue', {
          message: 'Peer skipped. Press Space or E to match again!'
        });
      }
    }
  }

  public reportAndBlock(socketId: string, reason: string): void {
    const session = this.sessions.get(socketId);
    if (!session) return;

    const partnerId = session.partnerSocketId;
    let reportedSessionToken = '';
    let reportedPseudonym = 'Unknown Peer';

    if (partnerId) {
      const partnerSession = this.sessions.get(partnerId);
      if (partnerSession) {
        reportedSessionToken = partnerSession.sessionToken;
        reportedPseudonym = partnerSession.pseudonym;

        // Mutual block: Ensure both never pair again (keyed by deviceId)
        session.blockedUserIds.add(partnerSession.deviceId);
        partnerSession.blockedUserIds.add(session.deviceId);
        this.tokenToBlockedPairs.set(session.deviceId, session.blockedUserIds);
        this.tokenToBlockedPairs.set(partnerSession.deviceId, partnerSession.blockedUserIds);
      }
    }

    const roomId = session.currentRoomId;
    const recentMessages = roomId ? [...(this.roomTranscripts.get(roomId) || [])] : [];

    // Log the report for administrative moderation (auto-purged after 7 days)
    const now = Date.now();
    const report: ModeratorReport = {
      id: uuidv4(),
      reporterPseudonym: session.pseudonym,
      reportedPseudonym,
      reportedSessionToken,
      category: 'user-report',
      severity: 2,
      reason: reason || 'Inappropriate behavior or community guidelines violation',
      recentMessages,
      timestamp: now,
      expiresAt: now + SEVEN_DAYS_MS,
    };
    this.reportsLog.push(report);

    if (roomId) {
      this.roomTranscripts.delete(roomId);
      contextTracker.clearRoom(roomId);
    }

    // Terminate room and inform both
    this.leaveRoom(socketId, 'Your partner left. This chat has ended.');

    const socket = this.io.sockets.sockets.get(socketId);
    if (socket) {
      socket.emit('report-acknowledged', {
        message: 'Peer reported and blocked. You will not be matched together again.'
      });
    }
  }

  public recordRoomMessage(roomId: string, msg: ChatMessage): void {
    const existing = this.roomTranscripts.get(roomId) || [];
    const updated = [
      ...existing,
      { senderPseudonym: msg.senderPseudonym, text: msg.text, timestamp: msg.timestamp }
    ].slice(-10);
    this.roomTranscripts.set(roomId, updated);
  }

  public registerInfraction(socketId: string): { count: number; cooldownSeconds: number } {
    const session = this.sessions.get(socketId);
    if (!session) return { count: 0, cooldownSeconds: 0 };

    session.infractionCount += 1;

    // Enforcement ladder: 3 mild strikes -> 30s cooldown, repeat -> 10 min (600s)
    if (session.infractionCount >= 3) {
      const priorCooldowns = this.cooldownEscalations.get(session.deviceId) || 0;
      const cooldownSeconds = priorCooldowns === 0 ? 30 : 600;
      this.cooldownEscalations.set(session.deviceId, priorCooldowns + 1);

      session.cooldownUntil = Date.now() + cooldownSeconds * 1000;
      session.infractionCount = 0;
      return { count: 3, cooldownSeconds };
    }

    return { count: session.infractionCount, cooldownSeconds: 0 };
  }

  public isShadowBanned(deviceId: string): boolean {
    return this.shadowBannedDevices.has(deviceId);
  }

  public setShadowBan(deviceId: string, enabled: boolean): void {
    if (enabled) this.shadowBannedDevices.add(deviceId);
    else this.shadowBannedDevices.delete(deviceId);
    for (const s of this.sessions.values()) {
      if (s.deviceId === deviceId) s.shadowBanned = enabled;
    }
  }

  public handleSeriousOffense(
    socketId: string,
    category: string,
    severity: number,
    involvesMinors: boolean = false,
    reason: string = 'Severe safety policy violation'
  ): { permanent: boolean; expiresAt: number | null } {
    const session = this.sessions.get(socketId);
    if (!session) return { permanent: false, expiresAt: Date.now() + TWENTY_FOUR_HOURS_MS };

    const count = (this.seriousOffenses.get(session.deviceId) || 0) + 1;
    this.seriousOffenses.set(session.deviceId, count);

    if (count >= 2) {
      this.setShadowBan(session.deviceId, true);
    }

    const permanent = involvesMinors || count >= 3;
    const now = Date.now();
    const expiresAt = permanent ? null : now + TWENTY_FOUR_HOURS_MS;

    banStore.set({
      key: session.deviceId,
      reason,
      severity: permanent ? 'permanent' : 'temp',
      createdAt: now,
      expiresAt,
    });
    banStore.set({
      key: session.ipHash,
      reason,
      severity: permanent ? 'permanent' : 'temp',
      createdAt: now,
      expiresAt,
    });

    const roomId = session.currentRoomId;
    const recentMessages = roomId ? [...(this.roomTranscripts.get(roomId) || [])] : [];

    this.reportsLog.push({
      id: uuidv4(),
      reporterPseudonym: 'SYSTEM_AUTO_MOD',
      reportedPseudonym: session.pseudonym,
      reportedSessionToken: session.sessionToken,
      category,
      severity,
      reason: permanent ? `[PERMANENT BAN] ${reason}` : `[24H BAN] ${reason}`,
      recentMessages,
      timestamp: now,
      expiresAt: now + SEVEN_DAYS_MS,
    });

    // Notify partner neutrally and end chat immediately
    if (roomId) {
      this.roomTranscripts.delete(roomId);
      contextTracker.clearRoom(roomId);
    }
    this.leaveRoom(socketId, 'Your partner left. This chat has ended.');

    const offenderSocket = this.io.sockets.sockets.get(socketId);
    if (offenderSocket) {
      offenderSocket.emit('account-banned', {
        permanent,
        expiresAt,
        message: permanent
          ? 'Your account has been permanently suspended for severe policy violations.'
          : 'Your chat was ended and your account is suspended for 24 hours due to explicit or solicitation content.',
      });
      offenderSocket.disconnect(true);
    }

    return { permanent, expiresAt };
  }

  public getStats(): QueueStatus {
    return {
      onlineCount: this.sessions.size,
      queueCount: this.waitingQueue.length,
      activeChatsCount: this.activeRooms.size
    };
  }

  public getReports(): ModeratorReport[] {
    const now = Date.now();
    this.reportsLog = this.reportsLog.filter((r) => r.expiresAt > now);
    return this.reportsLog;
  }

  public getPresencePins(): Array<{ seed: number }> {
    const pins: Array<{ seed: number }> = [];
    for (const s of this.sessions.values()) {
      pins.push({ seed: s.pinSeed });
      if (pins.length >= 60) break;
    }
    return pins;
  }

  private broadcastStats(): void {
    const stats = this.getStats();
    this.io.emit('stats-update', stats);
    this.io.emit('presence-pins', this.getPresencePins());
  }
}
