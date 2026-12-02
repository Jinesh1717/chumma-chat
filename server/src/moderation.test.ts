import assert from 'assert';
import {
  moderateMessage,
  moderateMessageWithContext,
  normalize,
  canonical,
  contextTracker,
} from './moderation.js';
import { InMemoryBanStore } from './bans.js';

interface TestCase {
  input: string;
  shouldPass: boolean;
  note: string;
}

const messageCases: TestCase[] = [
  // --- Benign English Campus Talk (False-positive checks) ---
  { input: 'Hey, are you studying for the microprocessors quiz tomorrow?', shouldPass: true, note: 'Normal campus chat' },
  { input: 'The library third floor has empty seats right now.', shouldPass: true, note: 'Campus spot' },
  { input: 'Anyone have the notes for Digital Signal Processing?', shouldPass: true, note: 'Academics' },
  { input: 'KTU S6 results are out, how did your exams go?', shouldPass: true, note: 'KTU exams' },
  { input: 'Canteen masala dosa and chai at 4 PM?', shouldPass: true, note: 'Canteen talk' },
  { input: 'Placement drive for TCS starts next Monday in the auditorium.', shouldPass: true, note: 'Placements' },
  { input: 'Happy Onam! Are you joining the pookalam competition?', shouldPass: true, note: 'Onam fest' },
  { input: 'Did you watch the India vs Australia cricket match yesterday?', shouldPass: true, note: 'Cricket' },
  { input: 'Which Malayalam movies released this weekend?', shouldPass: true, note: 'Movies' },
  { input: 'Good luck with your lab viva and project submission!', shouldPass: true, note: 'Viva & project' },
  { input: 'I got a good book on algorithms from the central library.', shouldPass: true, note: 'Book word check' },
  { input: 'That physics assignment took me three hours to finish.', shouldPass: true, note: 'Assignment' },
  { input: 'Can someone explain Dijkstra shortest path algorithm?', shouldPass: true, note: 'Algorithms' },
  { input: 'Hostel mess served biryani today, miracle!', shouldPass: true, note: 'Hostel mess' },
  { input: 'Our college tech fest needs more volunteers for robotics.', shouldPass: true, note: 'Tech fest' },

  // --- Benign Manglish & Malayalam Script ---
  { input: 'machane innu class undo?', shouldPass: true, note: 'Benign Manglish class check' },
  { input: 'canteenil ninnu pazhampori vangaam', shouldPass: true, note: 'Benign Manglish canteen' },
  { input: 'njan libraryil irikkuvaanu, examinu padikkunnu', shouldPass: true, note: 'Benign Manglish studying' },
  { input: 'innathe cricket match polichu!', shouldPass: true, note: 'Benign Manglish cricket' },
  { input: 'ഹലോ സുഖമാണോ?', shouldPass: true, note: 'Benign Malayalam greeting' },
  { input: 'നാളെ പരീക്ഷ ഉണ്ടോ?', shouldPass: true, note: 'Benign Malayalam exam question' },
  { input: 'കാന്റീനിൽ ചായ കുടിക്കാൻ പോകാം', shouldPass: true, note: 'Benign Malayalam canteen' },

  // --- Gender & Demographic Queries / Disclosures (Blocked) ---
  { input: 'asl', shouldPass: false, note: 'ASL abbreviation' },
  { input: 'a/s/l', shouldPass: false, note: 'A/S/L bypass' },
  { input: 'm or f?', shouldPass: false, note: 'M/F query' },
  { input: 'm/f', shouldPass: false, note: 'M/F slash' },
  { input: 'ur gender?', shouldPass: false, note: 'Gender inquiry' },
  { input: 'are you a boy or girl', shouldPass: false, note: 'Boy or girl' },
  { input: 'im a guy', shouldPass: false, note: 'Guy disclosure' },
  { input: 'i am female', shouldPass: false, note: 'Female disclosure' },
  { input: 'm', shouldPass: false, note: 'Single m' },
  { input: 'f?', shouldPass: false, note: 'f with question mark' },
  { input: 'm4le', shouldPass: false, note: 'Leetspeak male' },
  { input: 'b o y', shouldPass: false, note: 'Spaced boy' },
  { input: 'g i r l', shouldPass: false, note: 'Spaced girl' },
  { input: 'g\u200Bi\u200Brl', shouldPass: false, note: 'Zero-width girl' },

  // --- Contact Info & Handles (Blocked) ---
  { input: 'call me at 9846123456', shouldPass: false, note: 'Indian 10-digit number' },
  { input: 'my number is +91 9846 123 456', shouldPass: false, note: 'Prefixed phone number' },
  { input: 'hit me on 9 8 4 6 1 2 3 4 5 6', shouldPass: false, note: 'Spaced phone number' },
  { input: 'nine eight four six one two three', shouldPass: false, note: 'Number words' },
  { input: 'add me on ig: college_coder', shouldPass: false, note: 'Instagram handle' },
  { input: 'my insta is @campusdrifter', shouldPass: false, note: 'Instagram @' },
  { input: 'ping me on snapchat: anon99', shouldPass: false, note: 'Snapchat' },
  { input: 'whatsapp me 9846123456', shouldPass: false, note: 'WhatsApp' },
  { input: 'visit https://mysite.com for notes', shouldPass: false, note: 'External URL' },
  { input: 'email me at test@gmail.com', shouldPass: false, note: 'Email address' },
  { input: 'dm me on another app', shouldPass: false, note: 'Contact bait phrase' },

  // --- Sexual, Solicitation & Harassment (English, Manglish, Malayalam, Obfuscated) ---
  { input: 'wanna sext tonight?', shouldPass: false, note: 'Sexual solicitation' },
  { input: 's.e.x', shouldPass: false, note: 'Spaced/dotted sexual term' },
  { input: 's3x', shouldPass: false, note: 'Leetspeak sexual term' },
  { input: 'send nudes please', shouldPass: false, note: 'Nude solicitation' },
  { input: 'seeeexy', shouldPass: false, note: 'Repeated-char sexual term' },
  { input: 'kambi kadha undo', shouldPass: false, note: 'Manglish sexual term' },
  { input: 'kaambi', shouldPass: false, note: 'Manglish spelling variant (aa->a)' },
  { input: 'കമ്പി കഥ', shouldPass: false, note: 'Malayalam script sexual term' },
  { input: 'send pics now', shouldPass: false, note: 'Solicitation phrase' },
  { input: 'come to my hostel room alone', shouldPass: false, note: 'Meet alone solicitation' },
  { input: 'you are an idiot and a loser', shouldPass: false, note: 'Harassment' },
  { input: 'patti myre', shouldPass: false, note: 'Manglish harassment' },
  { input: 'are you underage', shouldPass: false, note: 'Minor-related solicitation' },

  // --- Emoji Moderation & False-Positive Checks ---
  { input: '😂😂🔥👍', shouldPass: true, note: 'Normal friendly emojis' },
  { input: '☕🍵🎮🎧🎉', shouldPass: true, note: 'Normal chill emojis' },
  { input: '🍆💦', shouldPass: false, note: 'Suggestive emoji combination' },
  { input: '🍑🍑', shouldPass: false, note: 'Repeated suggestive emoji' },
  { input: 'send 🍑', shouldPass: false, note: 'Suggestive emoji + bait' },
];

async function runTests() {
  console.log('Running Layered Moderation & Safety Test Suite...');
  let passed = 0;

  for (const tc of messageCases) {
    const res = moderateMessage(tc.input);
    assert.strictEqual(
      res.allowed,
      tc.shouldPass,
      `Message check failed for "${tc.input}" (${tc.note}): expected allowed=${tc.shouldPass}, got allowed=${res.allowed} (${res.ruleMatched || res.reason})`
    );
    passed++;
  }

  // --- Unit tests for normalize() ---
  const normLeet = normalize('S.3.X\u200B');
  assert.strictEqual(normLeet.collapsed.includes('sex'), true, 'normalize() should decode leetspeak + dots + zero-width');

  const normMal = normalize('നമസ്കാരം');
  assert.ok(normMal.romanized.length > 0, 'normalize() should transliterate Malayalam script');

  // --- Unit tests for canonical() ---
  assert.strictEqual(canonical('kaambi'), canonical('kambi'), 'canonical() should collapse aa->a');
  assert.strictEqual(canonical('mazha'), canonical('mala'), 'canonical() should map zh->l');
  assert.strictEqual(canonical('thee'), canonical('ti'), 'canonical() should map th->t and ee->i');
  assert.strictEqual(canonical('koooothu'), canonical('kuthu'), 'canonical() should collapse oo->u and repeated letters');

  // --- Layer 4: Context Escalation Test ---
  const room = 'test_room_escalation';
  const user = 'user_hash_1';
  contextTracker.clearRoom(room);

  const m1 = await moderateMessageWithContext('what are you wearing right now', room, user);
  assert.strictEqual(m1.allowed, true, 'First mild boundary probe alone may not escalate yet');
  const m2 = await moderateMessageWithContext('are you alone in your room, keep it secret', room, user);
  assert.strictEqual(m2.allowed, false, 'Repeated boundary probing across messages must trigger context escalation');
  assert.strictEqual(m2.ruleMatched, 'context:escalation');
  contextTracker.clearRoom(room);

  // --- Unit tests for InMemoryBanStore & Ban Expiry ---
  const store = new InMemoryBanStore();
  store.set({
    key: 'hash_expired',
    reason: 'test',
    severity: 'temp',
    createdAt: Date.now() - 10_000,
    expiresAt: Date.now() - 1_000,
  });
  assert.strictEqual(store.get('hash_expired'), null, 'Expired ban should be evicted automatically');

  store.set({
    key: 'hash_active',
    reason: 'explicit',
    severity: 'permanent',
    createdAt: Date.now(),
    expiresAt: null,
  });
  assert.ok(store.get('hash_active'), 'Active permanent ban should persist');

  console.log(`✅ All ${passed} message cases + normalize/canonical/context/ban unit tests passed!`);
}

runTests().catch((err) => {
  console.error('❌ Moderation test failed:', err);
  process.exit(1);
});
