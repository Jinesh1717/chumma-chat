import { v4 as uuidv4 } from 'uuid';

export const ALLOWED_DOMAIN = process.env.ALLOWED_DOMAIN || 'gecidukki.ac.in';

const ROMANTIC_ADJECTIVES = [
  'Velvet', 'Crimson', 'Sweetheart', 'Starlight', 'Cupid', 'Ruby', 'Scarlet',
  'Rose', 'Blushing', 'Enchanted', 'Secret', 'Moonlit', 'Forever', 'Passionate',
  'Tender', 'Celestial', 'Dreamy', 'Cherry', 'Golden', 'Darling', 'Honey'
];

const ROMANTIC_NOUNS = [
  'Crush', 'Romance', 'Admirer', 'Flame', 'Drifter', 'Soul', 'Heart', 'Spark',
  'Serenade', 'Whisper', 'Charm', 'Dreamer', 'Rover', 'Cherub', 'Beloved',
  'Cupid', 'Beacon', 'Poet', 'Rose', 'Angel', 'Butterfly'
];

const LOVE_CAR_COLORS = [
  '#e11d48', // Vibrant Rose Red
  '#ffffff', // Pure Sweetheart White
  '#be123c', // Deep Crimson Wine
  '#fb7185', // Soft Blush Pink
  '#dc2626', // Candy Apple Red
  '#f43f5e', // Hot Passion Rose
  '#991b1b', // Midnight Ruby
  '#fda4af', // Peaches & Cream
];

/**
 * Generate a privacy-preserving romantic pseudonym
 * Example: "VelvetCrush #482", "CrimsonAdmirer #319", "SecretLover #104"
 */
export function generatePseudonym(): { pseudonym: string; avatarColor: string } {
  const adj = ROMANTIC_ADJECTIVES[Math.floor(Math.random() * ROMANTIC_ADJECTIVES.length)];
  const noun = ROMANTIC_NOUNS[Math.floor(Math.random() * ROMANTIC_NOUNS.length)];
  const num = Math.floor(100 + Math.random() * 900);
  const color = LOVE_CAR_COLORS[Math.floor(Math.random() * LOVE_CAR_COLORS.length)];

  return {
    pseudonym: `${adj}${noun} #${num}`,
    avatarColor: color
  };
}

/**
 * Validates domain restriction against institutional policy
 */
export function validateCollegeEmail(email: string): { valid: boolean; error?: string } {
  if (!email || typeof email !== 'string') {
    return { valid: false, error: 'Institutional college email is required.' };
  }

  const cleanEmail = email.trim().toLowerCase();
  const domainPart = cleanEmail.split('@')[1];

  if (!domainPart) {
    return { valid: false, error: 'Invalid email address format.' };
  }

  if (domainPart !== ALLOWED_DOMAIN && !domainPart.endsWith(`.${ALLOWED_DOMAIN}`)) {
    return {
      valid: false,
      error: `Access Denied: Only verified institutional accounts ending with @${ALLOWED_DOMAIN} are authorized.`
    };
  }

  return { valid: true };
}

/**
 * Create an anonymous, zero-PII romantic session
 */
export function createAnonymousSession(email: string): {
  sessionToken: string;
  pseudonym: string;
  avatarColor: string;
  domain: string;
} {
  const { pseudonym, avatarColor } = generatePseudonym();
  const sessionToken = uuidv4();
  const domain = email.split('@')[1];

  return {
    sessionToken,
    pseudonym,
    avatarColor,
    domain
  };
}
