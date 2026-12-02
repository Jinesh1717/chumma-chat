/**
 * Layer 2: Manglish Phonetic Canonicalizer
 *
 * Reduces variable Manglish (Malayalam typed in English letters) and English
 * spellings to a single phonetic key so spelling variants map together.
 *
 * Canonicalization rules (applied in order):
 * 1. Lowercase and keep only a-z letters.
 * 2. Long vowel equivalences:
 *    - aa -> a, ee -> i, oo -> u, uu -> u, ii -> i, ei -> e
 * 3. Malayalam consonant digraph equivalences:
 *    - zh -> l  (e.g., "mazha" / "mala", "kuzhappam" / "kulappam")
 *    - th -> t, dh -> t  (aspirated/unaspirated dental stops)
 *    - bh -> b, ph -> f, kh -> k, gh -> g, jh -> j, sh -> s, chh -> ch
 *    - v / w -> v
 *    - z -> s
 * 4. Collapse consecutive duplicate letters (kk -> k, pp -> p, tt -> t, mm -> m, etc.).
 * 5. Drop vowels (a, e, i, o, u) except at the start of the word (index 0),
 *    preserving consonant skeleton + initial vowel distinction.
 */

export function canonical(word: string): string {
  let w = word.toLowerCase().replace(/[^a-z]/g, '');
  if (!w) return '';

  // Step 2: Long vowel equivalences
  w = w
    .replace(/aa+/g, 'a')
    .replace(/ee+/g, 'i')
    .replace(/ii+/g, 'i')
    .replace(/oo+/g, 'u')
    .replace(/uu+/g, 'u')
    .replace(/ei/g, 'e');

  // Step 3: Consonant digraphs & phonetic equivalents
  w = w
    .replace(/zh/g, 'l')
    .replace(/chh/g, 'ch')
    .replace(/th/g, 't')
    .replace(/dh/g, 't')
    .replace(/bh/g, 'b')
    .replace(/ph/g, 'f')
    .replace(/kh/g, 'k')
    .replace(/gh/g, 'g')
    .replace(/jh/g, 'j')
    .replace(/sh/g, 's')
    .replace(/mp/g, 'mb')
    .replace(/nt/g, 'nd')
    .replace(/nk/g, 'ng')
    .replace(/w/g, 'v')
    .replace(/z/g, 's');

  // Step 4: Collapse consecutive duplicate letters (kk -> k, pp -> p, etc.)
  w = w.replace(/(.)\1+/g, '$1');

  // Step 5: Drop internal vowels (keep index 0 and trailing vowel if word ends in a vowel)
  if (w.length > 2) {
    const first = w[0];
    const last = w[w.length - 1];
    const middle = w.slice(1, -1).replace(/[aeiou]/g, '');
    w = first + middle + last;
  } else if (w.length === 2) {
    // Keep as-is (e.g. "ti")
  }

  return w;
}
