import { NormalizedText } from './normalize.js';

/**
 * Layer 4: Conversation Context Scoring
 * Tracks a sliding window of the last 6 messages per user per room.
 * Maintains a time-decayed risk score and flags escalation patterns:
 * - repeated probing about appearance
 * - privacy / secrecy probing
 * - meeting alone / off-campus room invitations
 * - "send pics" style requests
 * - pushing to move to another app
 */

interface WindowEntry {
  text: string;
  riskPoints: number;
  timestamp: number;
}

export interface ContextAssessment {
  riskScore: number;
  escalated: boolean;
  uncertain: boolean;
  reason?: string;
}

const ESCALATION_SIGNALS: { pattern: RegExp; points: number; label: string }[] = [
  { pattern: /\b(what\s+are\s+you\s+wearing|how\s+do\s+you\s+look|describe\s+yourself|send\s+selfie|ur\s+pic)\b/i, points: 2.0, label: 'appearance probing' },
  { pattern: /\b(are\s+you\s+alone|roommate\s+out|nobody\s+around|keep\s+it\s+secret|dont\s+tell\s+anyone)\b/i, points: 2.0, label: 'privacy/secrecy probing' },
  { pattern: /\b(meet\s+me|come\s+to\s+my\s+room|come\s+outside|hostel\s+back|late\s+night\s+meet)\b/i, points: 2.2, label: 'meeting alone' },
  { pattern: /\b(send\s+me|show\s+me|one\s+pic|just\s+a\s+pic|snap\s+me|open\s+cam)\b/i, points: 2.0, label: 'pic/cam request' },
  { pattern: /\b(switch\s+to|talk\s+on|move\s+to|other\s+app|text\s+on|not\s+safe\s+here)\b/i, points: 1.5, label: 'off-platform push' },
];

const WINDOW_SIZE = 6;
const HALF_LIFE_MS = 3 * 60 * 1000; // 3-minute decay half-life

class ContextTracker {
  private windows: Map<string, WindowEntry[]> = new Map();

  private getKey(roomId: string, userKey: string): string {
    return `${roomId}:${userKey}`;
  }

  public recordAndAssess(roomId: string, userKey: string, norm: NormalizedText): ContextAssessment {
    const key = this.getKey(roomId, userKey);
    const now = Date.now();
    const existing = this.windows.get(key) || [];

    // Calculate risk points for current message
    let currentPoints = 0;
    const matchedLabels: string[] = [];
    for (const sig of ESCALATION_SIGNALS) {
      if (sig.pattern.test(norm.standard) || sig.pattern.test(norm.original)) {
        currentPoints += sig.points;
        matchedLabels.push(sig.label);
      }
    }

    const updated = [...existing, { text: norm.standard, riskPoints: currentPoints, timestamp: now }].slice(-WINDOW_SIZE);
    this.windows.set(key, updated);

    // Compute time-decayed cumulative risk score
    let totalScore = 0;
    for (const entry of updated) {
      const ageMs = Math.max(0, now - entry.timestamp);
      const decay = Math.pow(0.5, ageMs / HALF_LIFE_MS);
      totalScore += entry.riskPoints * decay;
    }

    if (totalScore >= 3.5) {
      return {
        riskScore: Number(totalScore.toFixed(2)),
        escalated: true,
        uncertain: false,
        reason: `Conversation escalation detected (${matchedLabels[0] || 'repeated boundary probing'}).`,
      };
    }

    return {
      riskScore: Number(totalScore.toFixed(2)),
      escalated: false,
      uncertain: totalScore >= 1.5,
    };
  }

  public getRecentWindow(roomId: string, userKey: string): string[] {
    const entries = this.windows.get(this.getKey(roomId, userKey)) || [];
    return entries.map((e) => e.text);
  }

  public clearRoom(roomId: string): void {
    const prefix = `${roomId}:`;
    for (const key of this.windows.keys()) {
      if (key.startsWith(prefix)) {
        this.windows.delete(key);
      }
    }
  }
}

export const contextTracker = new ContextTracker();
