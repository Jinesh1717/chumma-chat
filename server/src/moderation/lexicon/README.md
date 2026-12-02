# Moderation Lexicon Guide

This directory contains categorized term lists loaded by `server/src/moderation/lexicon.ts` at startup.

## Categories & Severity
- `sexual.json` (`severity: 3`): Explicit sexual terms and Manglish equivalents. Triggers immediate chat termination + 24h ban.
- `solicitation.json` (`severity: 3`): Solicitation, photo/video requests, and meetup-alone bait. Triggers immediate chat termination + 24h ban (or permanent ban for minor-related terms).
- `harassment.json` (`severity: 2`): Abusive/harassing terms. Triggers drop + warning + strike ladder.
- `contact-bait.json` (`severity: 1`): Off-platform migration bait. Triggers drop + warning + strike ladder.
- `emoji.json` (`severity: 1` or `3`): Suggestive emojis & bait keywords. Repeated suggestive emojis or suggestive emoji + bait trigger `severity: 3`.

## How Malayalam-Speaking Reviewers Should Extend These Files
1. Add base words in lowercase Roman/Manglish to `"terms"` (or multi-word phrases to `"phrases"`).
2. You do **not** need to add every spelling variation (e.g., `aa` vs `a`, `ee` vs `i`, `zh` vs `l`, `th` vs `t`, double consonants). The loader automatically passes each term through `canonical(word)` from `../canonical.ts`.
3. Matching rules:
   - Terms with canonical length `<= 4`: exact canonical word-boundary match (to avoid false positives on short campus words).
   - Terms with canonical length `> 4`: Levenshtein distance `<= 1` against canonicalized tokens.
   - Multi-word phrases: matched against the normalized text string.
4. Always test additions against `server/src/moderation.test.ts` (`npm run test:moderation`) to verify no false positives on normal campus talk (exams, canteen, KTU, placements, Onam, cricket, movies).
