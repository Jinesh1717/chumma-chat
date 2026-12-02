import { ModerationResult } from '../types.js';
import { normalize } from './normalize.js';
import { matchLexicon } from './lexicon.js';
import { checkEmojiModeration } from './emoji.js';
import { contextTracker } from './context.js';
import { classifyWithLlm } from './llm.js';

export { normalize } from './normalize.js';
export { canonical } from './canonical.js';
export { contextTracker } from './context.js';

export interface PipelineModerationResult extends ModerationResult {
  severity: 0 | 1 | 2 | 3;
  involvesMinors?: boolean;
}

// 1. GENDER IDENTIFIER & QUERY REGEXES (retained)
const GENDER_PATTERNS: RegExp[] = [
  /\b(?:a[\s/\\._-]*s[\s/\\._-]*l)\b/i,
  /\b(?:m[\s/\\._-]*f|f[\s/\\._-]*m)\b/i,
  /\b(?:m[\s/\\._-]*\?|f[\s/\\._-]*\?)\b/i,
  /\bgender\s*\??\b/i,
  /\b(?:ur|your|u)\s+gender\b/i,
  /\b(?:boy\s+or\s+girl|girl\s+or\s+boy|male\s+or\s+female|female\s+or\s+male)\b/i,
  /\b(?:are\s+you\s+a\s+(?:boy|girl|guy|lady|male|female))\b/i,
  /\b(?:u\s+(?:a\s+)?(?:boy|girl|guy|lady|male|female))\b/i,
  /\b(?:im|i\s*m|i\s+am)\s+(?:a\s+)?(?:boy|girl|guy|lady|male|female|man|woman)\b/i,
  /\b(?:male|female)\b/i,
  /\b(?:boy|girl|guy|lady|dude|gent|bro|sis)\b/i,
  /\b(?:man|woman|men|women)\b/i,
  /^\s*[mf]\s*$/i,
  /^\s*[mf]\s*\?/i,
  /\b[mf]\s*\?\s*$/i,
  /\b(?:i'?m|am)\s+[mf]\b/i,
  /\b(?:you|u)\s+[mf]\b/i,
];

// 2. CONTACT DETAILS & SOCIAL HANDLES REGEXES (retained)
const CONTACT_PATTERNS: RegExp[] = [
  /(?:(?:\+|00)91[\s.-]?)?[6-9]\d{9}\b/,
  /(?:(?:\+|00)91[\s.-]?)?[6-9][\s.-]?\d{3}[\s.-]?\d{3}[\s.-]?\d{3}\b/,
  /(?:(?:\+|00)91[\s.-]?)?[6-9][\s.-]?\d{4}[\s.-]?\d{5}\b/,
  /\b[6-9](?:\s*\d){9}\b/,
  /(?:(?:zero|one|two|three|four|five|six|seven|eight|nine)\s*){5,}/i,
  /\b(?:instagram|insta|ig)[\s:]*[@a-z0-9_.]+/i,
  /\b(?:snapchat|snap|sc)[\s:]*[@a-z0-9_.]+/i,
  /\b(?:whatsapp|wa\.me)[\s:]*\d+/i,
  /\b(?:t\.me|telegram)[\s:]*[@a-z0-9_.]+/i,
  /\b(?:discord|dc)[\s:]*[@a-z0-9_.]+/i,
  /(?:^|\s)@[a-zA-Z0-9_.]{3,30}\b/,
  /https?:\/\/[^\s]+/i,
  /www\.[^\s]+/i,
  /\b[a-zA-Z0-9-]+\.(?:com|in|org|net|edu|co|io|app|xyz|me|info|gov)(?:\/[^\s]*)?\b/i,
  /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z|a-z]{2,}\b/,
];

const HTML_TAG_PATTERN = /<[^>]*>?/gm;

export function sanitizeText(input: string): string {
  return input.replace(HTML_TAG_PATTERN, '').trim().slice(0, 500);
}

/**
 * Synchronous Layers 1-3 check (also keeps existing moderateMessage() API working).
 */
export function moderateMessage(rawText: string): PipelineModerationResult {
  const text = rawText.trim();

  if (text.length === 0) {
    return {
      allowed: false,
      severity: 1,
      reason: 'Message cannot be empty.',
      category: 'length',
    };
  }

  if (text.length > 500) {
    return {
      allowed: false,
      severity: 1,
      reason: 'Message exceeds the 500 character limit.',
      category: 'length',
    };
  }

  // Emoji-sequence check (blocks suggestive emoji combos & baiting)
  const emojiRes = checkEmojiModeration(text);
  if (emojiRes.blocked) {
    return {
      allowed: false,
      severity: emojiRes.severity,
      category: emojiRes.category,
      reason: emojiRes.reason,
      ruleMatched: emojiRes.ruleMatched,
    };
  }

  // Contact patterns on original text
  for (const pattern of CONTACT_PATTERNS) {
    if (pattern.test(text)) {
      return {
        allowed: false,
        severity: 1,
        reason:
          'To protect anonymity and community safety, sharing personal contact info, phone numbers, social handles, or links is prohibited.',
        category: 'contact',
        ruleMatched: pattern.source,
      };
    }
  }

  // Layer 1: Normalize
  const norm = normalize(text);

  // Gender patterns on original & normalized forms
  for (const pattern of GENDER_PATTERNS) {
    if (pattern.test(text) || pattern.test(norm.standard) || pattern.test(norm.collapsed)) {
      return {
        allowed: false,
        severity: 1,
        reason:
          'To protect anonymity and community safety, sharing or asking for gender identifiers, demographic info, or gender hints is prohibited.',
        category: 'gender',
        ruleMatched: pattern.source,
      };
    }
  }

  // Layers 2 & 3: Manglish canonicalizer + Lexicon matcher
  const lexMatch = matchLexicon(norm);
  if (lexMatch.matched) {
    const severity = (lexMatch.severity >= 3 ? 3 : lexMatch.severity === 2 ? 2 : 1) as 1 | 2 | 3;
    const category =
      lexMatch.category === 'contact-bait'
        ? 'contact'
        : (lexMatch.category as 'sexual' | 'solicitation' | 'harassment');

    return {
      allowed: false,
      severity,
      involvesMinors: lexMatch.involvesMinors,
      category,
      ruleMatched: `lexicon:${lexMatch.term}`,
      reason:
        severity >= 3
          ? 'Explicit sexual content or solicitation is strictly prohibited and results in immediate chat termination and suspension.'
          : 'This message violates campus community safety guidelines.',
    };
  }

  return { allowed: true, severity: 0 };
}

/**
 * Full 5-Layer Moderation Pipeline (includes Layer 4 context scoring + Layer 5 optional LLM).
 */
export async function moderateMessageWithContext(
  rawText: string,
  roomId: string,
  userKey: string
): Promise<PipelineModerationResult> {
  const baseResult = moderateMessage(rawText);
  if (!baseResult.allowed) {
    return baseResult;
  }

  const norm = normalize(rawText.trim());
  const ctxAssessment = contextTracker.recordAndAssess(roomId, userKey, norm);

  if (ctxAssessment.escalated) {
    return {
      allowed: false,
      severity: 2,
      category: 'solicitation',
      reason: ctxAssessment.reason || 'Escalating boundary-probing behavior is not allowed.',
      ruleMatched: 'context:escalation',
    };
  }

  if (ctxAssessment.uncertain && process.env.MODERATION_LLM_ENABLED === 'true') {
    const windowMsgs = contextTracker.getRecentWindow(roomId, userKey);
    const llmVerdict = await classifyWithLlm(windowMsgs, ctxAssessment.riskScore);
    if (llmVerdict.category !== 'safe' && llmVerdict.severity >= 1) {
      return {
        allowed: false,
        severity: llmVerdict.severity,
        category: llmVerdict.category,
        reason: llmVerdict.reason || 'Message flagged by safety classifier.',
        ruleMatched: 'llm:classifier',
      };
    }
  }

  return { allowed: true, severity: 0 };
}
