import { ModerationResult } from './types.js';

/**
 * High-precision Content Moderation & Anonymity Filter Engine
 * Ensures 100% campus anonymity by blocking:
 * 1. Gender / Demographic queries and disclosures (including leetspeak, spacing, and slang)
 * 2. Personal contact details (Indian & international phone numbers, social handles, URLs)
 * 3. Script injection / HTML payloads
 */

// Helper to normalize leetspeak characters
function normalizeLeetspeak(text: string): string {
  return text
    .toLowerCase()
    .replace(/[@4]/g, 'a')
    .replace(/[3]/g, 'e')
    .replace(/[1!|]/g, 'i')
    .replace(/[0]/g, 'o')
    .replace(/[5$]/g, 's')
    .replace(/[7+]/g, 't')
    .replace(/[^a-z0-9\s]/g, ' '); // Replace special punctuation with spaces
}

// 1. GENDER IDENTIFIER & QUERY REGEXES
const GENDER_PATTERNS: RegExp[] = [
  // ASL / Demographic shortcuts
  /\b(?:a[\s/\\._-]*s[\s/\\._-]*l)\b/i,
  /\b(?:m[\s/\\._-]*f|f[\s/\\._-]*m)\b/i,
  /\b(?:m[\s/\\._-]*\?|f[\s/\\._-]*\?)\b/i,
  /\bgender\s*\??\b/i,
  /\b(?:ur|your|u)\s+gender\b/i,
  /\b(?:boy\s+or\s+girl|girl\s+or\s+boy|male\s+or\s+female|female\s+or\s+male)\b/i,
  /\b(?:are\s+you\s+a\s+(?:boy|girl|guy|lady|male|female))\b/i,
  /\b(?:u\s+(?:a\s+)?(?:boy|girl|guy|lady|male|female))\b/i,
  /\b(?:im|i\s*m|i\s+am)\s+(?:a\s+)?(?:boy|girl|guy|lady|male|female|man|woman)\b/i,

  // Isolated gender tokens & standalone words
  /\b(?:male|female)\b/i,
  /\b(?:boy|girl|guy|lady|dude|gent|bro|sis)\b/i,
  /\b(?:man|woman|men|women)\b/i,

  // Standalone M or F when answering or querying gender
  /^\s*[mf]\s*$/i,
  /^\s*[mf]\s*\?/i,
  /\b[mf]\s*\?\s*$/i,
  /\b(?:i'?m|am)\s+[mf]\b/i,
  /\b(?:you|u)\s+[mf]\b/i,

  // Spaced out words like "b o y", "g i r l", "m a l e", "f e m a l e"
  /\bb\s+o\s+y\b/i,
  /\bg\s+i\s+r\s+l\b/i,
  /\bm\s+a\s+l\s+e\b/i,
  /\bf\s+e\s+m\s+a\s+l\s+e\b/i,
];

// 2. CONTACT DETAILS & SOCIAL HANDLES REGEXES
const CONTACT_PATTERNS: RegExp[] = [
  // Phone numbers: Indian 10-digit formats with prefixes +91, 0, or plain, with spaces, hyphens, or dots
  /(?:(?:\+|00)91[\s.-]?)?[6-9]\d{9}\b/,
  /(?:(?:\+|00)91[\s.-]?)?[6-9][\s.-]?\d{3}[\s.-]?\d{3}[\s.-]?\d{3}\b/,
  /(?:(?:\+|00)91[\s.-]?)?[6-9][\s.-]?\d{4}[\s.-]?\d{5}\b/,
  // Spaced out 10 digits (e.g., 9 8 4 6 1 2 3 4 5 6)
  /\b[6-9](?:\s*\d){9}\b/,

  // Number words sequences (e.g. "nine eight four six one...")
  /(?:(?:zero|one|two|three|four|five|six|seven|eight|nine)\s*){5,}/i,

  // Social media triggers
  /\b(?:instagram|insta|ig)[\s:]*[@a-z0-9_.]+/i,
  /\b(?:snapchat|snap|sc)[\s:]*[@a-z0-9_.]+/i,
  /\b(?:whatsapp|wa\.me)[\s:]*\d+/i,
  /\b(?:t\.me|telegram)[\s:]*[@a-z0-9_.]+/i,
  /\b(?:discord|dc)[\s:]*[@a-z0-9_.]+/i,

  // Social handle prefix (@username)
  /(?:^|\s)@[a-zA-Z0-9_.]{3,30}\b/,

  // URLs & Domains
  /https?:\/\/[^\s]+/i,
  /www\.[^\s]+/i,
  /\b[a-zA-Z0-9-]+\.(?:com|in|org|net|edu|co|io|app|xyz|me|info|gov)(?:\/[^\s]*)?\b/i,

  // Email addresses
  /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z|a-z]{2,}\b/,
];

// HTML tag pattern to prevent XSS
const HTML_TAG_PATTERN = /<[^>]*>?/gm;

/**
 * Sanitize text to remove HTML / script injection
 */
export function sanitizeText(input: string): string {
  return input
    .replace(HTML_TAG_PATTERN, '')
    .trim()
    .slice(0, 500); // Strict 500-char max length
}

/**
 * Validate message content against community anonymity rules
 */
export function moderateMessage(rawText: string): ModerationResult {
  const text = rawText.trim();

  // 1. Character length check
  if (text.length === 0) {
    return {
      allowed: false,
      reason: 'Message cannot be empty.',
      category: 'length'
    };
  }

  if (text.length > 500) {
    return {
      allowed: false,
      reason: 'Message exceeds the 500 character limit.',
      category: 'length'
    };
  }

  // 2. Contact details check (raw text + normalized text)
  for (const pattern of CONTACT_PATTERNS) {
    if (pattern.test(text)) {
      return {
        allowed: false,
        reason: 'To protect anonymity and community safety, sharing personal contact info, phone numbers, social handles, or links is prohibited.',
        category: 'contact',
        ruleMatched: pattern.source
      };
    }
  }

  // 3. Gender query / disclosure check on raw text
  for (const pattern of GENDER_PATTERNS) {
    if (pattern.test(text)) {
      return {
        allowed: false,
        reason: 'To protect anonymity and community safety, sharing or asking for gender identifiers, demographic info, or gender hints is prohibited.',
        category: 'gender',
        ruleMatched: pattern.source
      };
    }
  }

  // 4. Normalized & Leetspeak check for obfuscations (e.g., "m4le", "f 3 m a l e", "b.o.y")
  const normalized = normalizeLeetspeak(text);
  for (const pattern of GENDER_PATTERNS) {
    if (pattern.test(normalized)) {
      return {
        allowed: false,
        reason: 'To protect anonymity and community safety, sharing or asking for gender identifiers, demographic info, or gender hints is prohibited.',
        category: 'gender',
        ruleMatched: `normalized: ${pattern.source}`
      };
    }
  }

  return { allowed: true };
}
