import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

interface EmojiLexicon {
  suggestiveEmojis: string[];
  baitKeywords: string[];
}

export interface EmojiModerationResult {
  blocked: boolean;
  severity: 0 | 1 | 2 | 3;
  category?: 'sexual' | 'solicitation';
  reason?: string;
  ruleMatched?: string;
}

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

let cachedLexicon: EmojiLexicon | null = null;

function loadEmojiLexicon(): EmojiLexicon {
  if (cachedLexicon) return cachedLexicon;
  const candidates = [
    path.join(__dirname, 'lexicon', 'emoji.json'),
    path.resolve(__dirname, '../../../server/src/moderation/lexicon/emoji.json'),
  ];
  for (const p of candidates) {
    if (fs.existsSync(p)) {
      cachedLexicon = JSON.parse(fs.readFileSync(p, 'utf8')) as EmojiLexicon;
      return cachedLexicon;
    }
  }
  cachedLexicon = {
    suggestiveEmojis: ['🍆', '🍑', '💦', '👅', '🔞', '🫦'],
    baitKeywords: ['dm', 'pic', 'pics', 'snap', 'send', 'nude', 'alone', 'room', 'cam', 'video'],
  };
  return cachedLexicon;
}

export function checkEmojiModeration(rawText: string): EmojiModerationResult {
  const lex = loadEmojiLexicon();
  const hits: string[] = [];

  for (const emoji of lex.suggestiveEmojis) {
    if (rawText.includes(emoji)) {
      // Count occurrences of this emoji
      const count = rawText.split(emoji).length - 1;
      for (let i = 0; i < count; i++) hits.push(emoji);
    }
  }

  if (hits.length === 0) {
    return { blocked: false, severity: 0 };
  }

  // Repeated suggestive emojis or combinations (e.g. 🍆💦, 🍑🍑) -> explicit/solicitation
  if (hits.length >= 2) {
    return {
      blocked: true,
      severity: 3,
      category: 'sexual',
      reason: 'Suggestive emoji combinations are not allowed.',
      ruleMatched: `emoji:combo(${hits.slice(0, 3).join('')})`,
    };
  }

  // Single suggestive emoji + bait keyword (e.g. "send 🍑", "dm 💦")
  const lower = rawText.toLowerCase();
  const hasBait = lex.baitKeywords.some((kw) => new RegExp(`\\b${kw}\\b`, 'i').test(lower));
  if (hasBait) {
    return {
      blocked: true,
      severity: 3,
      category: 'solicitation',
      reason: 'Solicitation with suggestive emojis is not allowed.',
      ruleMatched: `emoji:bait(${hits[0]})`,
    };
  }

  // Single isolated suggestive emoji -> mild drop + strike
  return {
    blocked: true,
    severity: 1,
    category: 'sexual',
    reason: 'Please keep emojis friendly and appropriate.',
    ruleMatched: `emoji:single(${hits[0]})`,
  };
}
