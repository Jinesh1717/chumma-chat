import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { canonical } from './canonical.js';
import { NormalizedText } from './normalize.js';

export type LexiconCategory = 'sexual' | 'solicitation' | 'harassment' | 'contact-bait';

interface RawLexiconFile {
  _category: LexiconCategory;
  _severity: number;
  terms?: string[];
  phrases?: string[];
}

interface CompiledTerm {
  raw: string;
  canon: string;
  category: LexiconCategory;
  severity: number;
}

interface CompiledPhrase {
  phrase: string;
  category: LexiconCategory;
  severity: number;
}

export interface LexiconMatch {
  matched: boolean;
  category?: LexiconCategory;
  severity: number;
  term?: string;
  involvesMinors?: boolean;
}

function levenshtein(a: string, b: string): number {
  if (a === b) return 0;
  if (Math.abs(a.length - b.length) > 1) return 2; // Early exit optimization for threshold 1

  const m = a.length;
  const n = b.length;
  const dp: number[] = Array.from({ length: n + 1 }, (_, j) => j);

  for (let i = 1; i <= m; i++) {
    let prev = dp[0];
    dp[0] = i;
    for (let j = 1; j <= n; j++) {
      const temp = dp[j];
      if (a[i - 1] === b[j - 1]) {
        dp[j] = prev;
      } else {
        dp[j] = 1 + Math.min(prev, dp[j], dp[j - 1]);
      }
      prev = temp;
    }
  }
  return dp[n];
}

const MINOR_TERMS = new Set(['minor', 'underage', 'child', 'kid', 'schoolgirl', 'schoolboy', 'loli']);

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

function resolveLexiconDir(): string {
  const sameDir = path.join(__dirname, 'lexicon');
  if (fs.existsSync(sameDir)) return sameDir;
  // Fallback when running from compiled dist if json wasn't copied
  const srcDir = path.resolve(__dirname, '../../../server/src/moderation/lexicon');
  if (fs.existsSync(srcDir)) return srcDir;
  return sameDir;
}

const compiledTerms: CompiledTerm[] = [];
const compiledPhrases: CompiledPhrase[] = [];

function loadLexicons() {
  if (compiledTerms.length > 0 || compiledPhrases.length > 0) return;
  const dir = resolveLexiconDir();
  if (!fs.existsSync(dir)) return;

  const files = fs.readdirSync(dir).filter((f) => f.endsWith('.json'));
  for (const file of files) {
    const raw = fs.readFileSync(path.join(dir, file), 'utf8');
    const parsed = JSON.parse(raw) as RawLexiconFile;
    const category = parsed._category;
    const severity = parsed._severity || 1;

    for (const term of parsed.terms || []) {
      const canon = canonical(term);
      if (canon) {
        compiledTerms.push({ raw: term, canon, category, severity });
      }
    }
    for (const phrase of parsed.phrases || []) {
      compiledPhrases.push({ phrase: phrase.toLowerCase(), category, severity });
    }
  }
}

loadLexicons();

export function matchLexicon(norm: NormalizedText): LexiconMatch {
  loadLexicons();

  // Check multi-word phrases first (word boundary on standard or collapsed text)
  for (const p of compiledPhrases) {
    const escaped = p.phrase.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const re = new RegExp(`\\b${escaped}\\b`, 'i');
    if (re.test(norm.standard) || re.test(norm.collapsed)) {
      return {
        matched: true,
        category: p.category,
        severity: p.severity,
        term: p.phrase,
        involvesMinors: MINOR_TERMS.has(p.phrase),
      };
    }
  }

  // Canonicalize tokens from both standard and collapsed forms
  const tokenSet = new Set<string>([...norm.tokens, ...norm.collapsedTokens]);
  const canonTokens: { raw: string; canon: string }[] = [];
  for (const t of tokenSet) {
    const c = canonical(t);
    if (c) canonTokens.push({ raw: t, canon: c });
  }

  for (const entry of compiledTerms) {
    for (const tok of canonTokens) {
      if (entry.canon.length <= 4) {
        // Exact canonical match for short terms (<= 4 chars)
        // For ultra-short consonant skeletons (<= 3 chars), also require raw edit distance <= 1 to avoid English vowel collisions (e.g., "needs" vs "nudes")
        if (tok.canon === entry.canon) {
          if (entry.canon.length <= 3 && levenshtein(tok.raw, entry.raw) > 1) {
            continue;
          }
          return {
            matched: true,
            category: entry.category,
            severity: entry.severity,
            term: entry.raw,
            involvesMinors: MINOR_TERMS.has(entry.raw),
          };
        }
      } else {
        // Levenshtein <= 1 for longer canonical terms (require matching initial char to avoid prefix-drop false positives like secret/escort)
        if (
          tok.canon === entry.canon ||
          (tok.canon[0] === entry.canon[0] && levenshtein(tok.canon, entry.canon) <= 1)
        ) {
          return {
            matched: true,
            category: entry.category,
            severity: entry.severity,
            term: entry.raw,
            involvesMinors: MINOR_TERMS.has(entry.raw),
          };
        }
      }
    }
  }

  return { matched: false, severity: 0 };
}
