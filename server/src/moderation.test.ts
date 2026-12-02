import { moderateMessage } from './moderation.js';

const testCases: { input: string; shouldPass: boolean; note: string }[] = [
  // Harmless campus messages that MUST pass
  { input: 'Hey, are you studying for the microprocessors quiz tomorrow?', shouldPass: true, note: 'Normal campus chat' },
  { input: 'The library third floor has empty seats right now.', shouldPass: true, note: 'Campus spot' },
  { input: 'Anyone have the notes for Digital Signal Processing?', shouldPass: true, note: 'Academics' },
  { input: 'I love drifting around the clocktower in this toy car!', shouldPass: true, note: 'Game discussion' },

  // Gender queries & disclosures that MUST be blocked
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

  // Contact info & handles that MUST be blocked
  { input: 'call me at 9846123456', shouldPass: false, note: 'Indian 10-digit number' },
  { input: 'my number is +91 9846 123 456', shouldPass: false, note: 'Prefixed phone number' },
  { input: 'hit me on 9 8 4 6 1 2 3 4 5 6', shouldPass: false, note: 'Spaced phone number' },
  { input: 'add me on ig: college_coder', shouldPass: false, note: 'Instagram handle' },
  { input: 'my insta is @campusdrifter', shouldPass: false, note: 'Instagram @' },
  { input: 'ping me on snapchat: anon99', shouldPass: false, note: 'Snapchat' },
  { input: 'visit https://mysite.com for notes', shouldPass: false, note: 'External URL' },
];

console.log('Running Moderation Engine Benchmark...');
let passedTests = 0;
for (const tc of testCases) {
  const res = moderateMessage(tc.input);
  const ok = res.allowed === tc.shouldPass;
  if (!ok) {
    console.error(`❌ FAILED: "${tc.input}" (expected pass=${tc.shouldPass}, got pass=${res.allowed}, reason=${res.reason})`);
  } else {
    passedTests++;
  }
}

console.log(`Summary: ${passedTests}/${testCases.length} tests passed.`);
if (passedTests === testCases.length) {
  console.log('✅ ALL MODERATION RULES AND BYPASS CHECKS PASSED PERFECTLY!');
}
