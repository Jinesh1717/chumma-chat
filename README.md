# Campus Lounge

An anonymous, campus-only, real-time chat and mini-game lounge for verified college students.

## Features
- **College-Only OTP Auth:** Verifies institutional email domains (`ALLOWED_DOMAIN`, default `gecidukki.ac.in`) via 6-digit OTP (`nodemailer` SMTP in production; console log in dev).
- **Clean Messenger UI:** Light and dark themes (persisted in `localStorage`), `Inter` + `Noto Sans Malayalam` typography, responsive split layout with collapsible games/soundboard panel (bottom sheet on mobile), and accessibility support (`aria-live`, focus rings, `prefers-reduced-motion`).
- **5-Layer Moderation Pipeline:** Protects students from sexual content, solicitation, harassment, gender probing, and contact sharing across English, Malayalam script (`U+0D00–U+0D7F`), and Manglish.
- **10 Server-Authoritative Mini-Games:** Would You Rather, Malayalam Cinema Emoji Guess, Trivia Duel, Typing Race, Two Truths & a Lie, Word Chain, Connect-4, Quick Doodle, Tic-Tac-Toe, and Rock-Paper-Scissors.
- **Shared Soundboard & Icebreakers:** 6 Web Audio API sound effects with 4-second server debounce and 50 campus icebreakers.

## Setup & Scripts
```bash
# Install dependencies
npm --prefix server install
npm --prefix client install

# Configure environment
cp .env.example .env

# Run dev servers (backend + frontend)
npm run dev

# Typecheck, build, and run all tests
npm run typecheck
npm run build
npm test
```

## Environment Variables
See `.env.example` for the complete list:
- `PORT`: Server port (default `4000`)
- `NODE_ENV`: `development` or `production`
- `ALLOWED_DOMAIN`: Allowed college email domain (default `gecidukki.ac.in`)
- `SERVER_SECRET`: HMAC-SHA256 secret for `emailHash` and OTP hashing (required in production)
- `ADMIN_TOKEN`: Bearer / `x-admin-token` secret protecting `GET /api/admin/reports`
- `CLIENT_ORIGIN`: Comma-separated CORS allowlist
- `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM`: SMTP settings for OTP emails
- `MODERATION_LLM_ENABLED`, `ANTHROPIC_API_KEY`: Optional Layer 5 LLM safety classifier

## Moderation Architecture
1. **Normalize (`server/src/moderation/normalize.ts`):** NFKC, strip zero-width/control chars, Malayalam-to-Roman transliteration, leetspeak mapping, single-letter de-separation, repeated-char collapsing.
2. **Manglish Canonicalizer (`server/src/moderation/canonical.ts`):** Phonetic reduction (`aa->a`, `ee->i`, `oo->u`, `zh->l`, `th/dh->t`, `mp->mb`, collapsed doubles, internal vowel drop).
3. **Lexicon Matcher (`server/src/moderation/lexicon.ts`):** Categorized JSON lexicons (`sexual`, `solicitation`, `harassment`, `contact-bait`) with word-boundary matching and Levenshtein `<= 1` for longer terms.
4. **Context Scoring (`server/src/moderation/context.ts`):** 6-message sliding window per user per room with time-decayed risk scoring.
5. **Optional LLM Classifier (`server/src/moderation/llm.ts`):** Runs only on uncertain elevated-risk windows when `MODERATION_LLM_ENABLED=true`, with a 1.5s timeout.

### Extending the Manglish Lexicon
See `server/src/moderation/lexicon/README.md` for guidelines on adding lowercase base terms and running `npm run test:moderation` to guard against false positives.

## Privacy Statement
- Raw email addresses are **never** stored or logged after OTP verification.
- Only a salted cryptographic hash (`emailHash = HMAC-SHA256(email, SERVER_SECRET)`) is retained in memory to enforce temporary (24h) or permanent bans.
- Incident reports (via Report & Block or automatic serious-offense flags) attach the last 10 room messages for moderator review and are automatically purged after **7 days**.
