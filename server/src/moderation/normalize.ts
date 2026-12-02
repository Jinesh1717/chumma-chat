/**
 * Layer 1: Text Normalization & Malayalam-to-Roman Transliteration
 * - Unicode NFKC normalization
 * - Zero-width and control character stripping
 * - Malayalam script (U+0D00–U+0D7F) transliteration to Roman
 * - Leetspeak and lookalike mapping
 * - Single-letter sequence de-separation ("b o y" -> "boy", "s.e.x" -> "sex")
 * - Repeated character collapsing (returns both single-collapsed and double-collapsed forms)
 */

const MALAYALAM_INDEPENDENT_VOWELS: Record<string, string> = {
  '\u0D05': 'a',  // അ
  '\u0D06': 'aa', // ആ
  '\u0D07': 'i',  // ഇ
  '\u0D08': 'ee', // ഈ
  '\u0D09': 'u',  // ഉ
  '\u0D0A': 'oo', // ഊ
  '\u0D0B': 'ru', // ഋ
  '\u0D0E': 'e',  // എ
  '\u0D0F': 'e',  // ഏ
  '\u0D10': 'ai', // ഐ
  '\u0D12': 'o',  // ഒ
  '\u0D13': 'o',  // ഓ
  '\u0D14': 'au', // ഔ
};

const MALAYALAM_CONSONANTS: Record<string, string> = {
  '\u0D15': 'k',   // ക
  '\u0D16': 'kh',  // ഖ
  '\u0D17': 'g',   // ഗ
  '\u0D18': 'gh',  // ഘ
  '\u0D19': 'ng',  // ങ
  '\u0D1A': 'ch',  // ച
  '\u0D1B': 'chh', // ഛ
  '\u0D1C': 'j',   // ജ
  '\u0D1D': 'jh',  // ഝ
  '\u0D1E': 'nj',  // ഞ
  '\u0D1F': 't',   // ട
  '\u0D20': 'th',  // ഠ
  '\u0D21': 'd',   // ഡ
  '\u0D22': 'dh',  // ഢ
  '\u0D23': 'n',   // ണ
  '\u0D24': 'th',  // ത
  '\u0D25': 'th',  // ഥ
  '\u0D26': 'd',   // ദ
  '\u0D27': 'dh',  // ധ
  '\u0D28': 'n',   // ന
  '\u0D2A': 'p',   // പ
  '\u0D2B': 'ph',  // ഫ
  '\u0D2C': 'b',   // ബ
  '\u0D2D': 'bh',  // ഭ
  '\u0D2E': 'm',   // മ
  '\u0D2F': 'y',   // യ
  '\u0D30': 'r',   // ര
  '\u0D31': 'r',   // റ
  '\u0D32': 'l',   // ല
  '\u0D33': 'l',   // ള
  '\u0D34': 'zh',  // ഴ
  '\u0D35': 'v',   // വ
  '\u0D36': 'sh',  // ശ
  '\u0D37': 'sh',  // ഷ
  '\u0D38': 's',   // സ
  '\u0D39': 'h',   // ഹ
};

const MALAYALAM_MATRAS: Record<string, string> = {
  '\u0D3E': 'aa', // ാ
  '\u0D3F': 'i',  // ി
  '\u0D40': 'ee', // ീ
  '\u0D41': 'u',  // ു
  '\u0D42': 'oo', // ൂ
  '\u0D43': 'ru', // ൃ
  '\u0D46': 'e',  // െ
  '\u0D47': 'e',  // േ
  '\u0D48': 'ai', // ൈ
  '\u0D4A': 'o',  // ൊ
  '\u0D4B': 'o',  // ോ
  '\u0D4C': 'au', // ൗ
  '\u0D57': 'au', // ൗ
};

const MALAYALAM_CHILLU: Record<string, string> = {
  '\u0D7A': 'n', // ൺ
  '\u0D7B': 'n', // ൻ
  '\u0D7C': 'r', // ർ
  '\u0D7D': 'l', // ൽ
  '\u0D7E': 'l', // ൾ
  '\u0D7F': 'k', // ൿ
};

const VIRAMA = '\u0D4D';   // ്
const ANUSVARA = '\u0D02'; // ം
const VISARGA = '\u0D03';  // ഃ

export function transliterateMalayalam(input: string): string {
  let out = '';
  const chars = Array.from(input);

  for (let i = 0; i < chars.length; i++) {
    const ch = chars[i];
    const next = chars[i + 1];

    if (MALAYALAM_INDEPENDENT_VOWELS[ch]) {
      out += MALAYALAM_INDEPENDENT_VOWELS[ch];
    } else if (MALAYALAM_CONSONANTS[ch]) {
      out += MALAYALAM_CONSONANTS[ch];
      if (next === VIRAMA) {
        i++; // suppress inherent 'a'
      } else if (next && MALAYALAM_MATRAS[next]) {
        out += MALAYALAM_MATRAS[next];
        i++;
      } else {
        out += 'a';
      }
    } else if (MALAYALAM_CHILLU[ch]) {
      out += MALAYALAM_CHILLU[ch];
    } else if (ch === ANUSVARA) {
      out += 'm';
    } else if (ch === VISARGA) {
      out += 'h';
    } else if (ch === VIRAMA) {
      // standalone virama, skip
    } else {
      out += ch;
    }
  }

  return out;
}

export interface NormalizedText {
  original: string;
  romanized: string;
  /** Leetspeak-mapped, punctuation-cleaned, single-letter sequences merged, max 2 repeated chars */
  standard: string;
  /** Same as standard, but repeated chars collapsed to 1 (e.g. cooool -> col) */
  collapsed: string;
  /** Whitespace-tokenized words from standard form */
  tokens: string[];
  /** Whitespace-tokenized words from collapsed form */
  collapsedTokens: string[];
}

function mapLeetspeak(text: string): string {
  // Replace @ with 'a' when inside words (e.g., h@te, s@x, m@le) while preserving standalone @handle detection on original
  let mapped = text.replace(/([a-z0-9])@([a-z0-9])/gi, '$1a$2');
  mapped = mapped.replace(/@([a-z0-9]{1,3}\b)/gi, 'a$1');

  return mapped
    .replace(/4/g, 'a')
    .replace(/3/g, 'e')
    .replace(/[1!|]/g, 'i')
    .replace(/0/g, 'o')
    .replace(/[5$]/g, 's')
    .replace(/7/g, 't');
}

function mergeSingleLetterSequences(text: string): string {
  // Merge sequences like "b o y", "s.e.x", "m a l e" (3+ single alphanumeric tokens separated by spaces/dots/dashes)
  return text.replace(
    /(?:^|\s)([a-z0-9])(?:[\s._-]+[a-z0-9]){2,}(?=\s|$)/gi,
    (match) => {
      const leadingSpace = match.startsWith(' ') ? ' ' : '';
      return leadingSpace + match.replace(/[\s._-]+/g, '');
    }
  );
}

export function normalize(input: string): NormalizedText {
  // 1. NFKC + strip zero-width & control chars
  const cleaned = input
    .normalize('NFKC')
    .replace(/[\u200B-\u200F\u202A-\u202E\u2060-\u206F\uFEFF]/g, '')
    .replace(/[\x00-\x09\x0B\x0C\x0E-\x1F\x7F]/g, '')
    .toLowerCase()
    .trim();

  // 2. Transliterate Malayalam script if present
  const romanized = /[\u0D00-\u0D7F]/.test(cleaned)
    ? transliterateMalayalam(cleaned)
    : cleaned;

  // 3. Map leetspeak & lookalikes
  const leetMapped = mapLeetspeak(romanized);

  // 4. Merge single-letter obfuscated sequences before stripping punctuation
  const merged = mergeSingleLetterSequences(leetMapped);

  // 5. Replace non-alphanumeric with spaces and normalize whitespace
  const spaced = merged.replace(/[^a-z0-9\s]/g, ' ').replace(/\s+/g, ' ').trim();

  // 6. Two forms for repeated-letter collapsing
  const standard = spaced.replace(/(.)\1{2,}/g, '$1$1');
  const collapsed = spaced.replace(/(.)\1+/g, '$1');

  return {
    original: input,
    romanized,
    standard,
    collapsed,
    tokens: standard ? standard.split(' ') : [],
    collapsedTokens: collapsed ? collapsed.split(' ') : [],
  };
}
