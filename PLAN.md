# Implementation Plan

## Phase 1: Security and Auth
- **Real Email OTP Verification (`server/src/auth.ts`, `server/src/server.ts`, `client/src/components/LandingEntrance.tsx`):**
  - `POST /api/auth/request-otp`: validate institutional domain (`ALLOWED_DOMAIN`, default `gecidukki.ac.in`), generate 6-digit OTP, store salted hash (`HMAC-SHA256`) with 10-min expiry and max 5 attempts, send via `nodemailer` (or log to server console in non-production when SMTP is not configured).
  - `POST /api/auth/verify-otp`: verify OTP hash/expiry/attempts, check persistent ban store by `emailHash`, issue ephemeral `sessionToken` (`uuid`) bound to `emailHash = HMAC-SHA256(email, SERVER_SECRET)` (never store or log raw email after verification).
  - Rate-limit both endpoints per IP (`express-rate-limit`) and per `emailHash`.
- **Dev-only Test UI Gating:**
  - Gate quick-test student buttons and domain-rejection test UI behind `import.meta.env.DEV` on the client and `NODE_ENV !== 'production'` on the server (`/api/auth/dev-verify` or dev-only bypass).
- **Admin Endpoint Protection:**
  - Protect `GET /api/admin/reports` with `x-admin-token` / `Authorization: Bearer <ADMIN_TOKEN>` header using `crypto.timingSafeEqual`. Return `401` on missing/invalid token.
- **Socket.IO Hardening (`server/src/server.ts`, `server/src/validation.ts`):**
  - Authenticate socket handshake using `socket.handshake.auth.sessionToken` against server-side issued sessions; reject unauthenticated connections.
  - Validate every incoming socket event payload with `zod`; drop invalid payloads and count repeated invalid payloads as strikes.
  - Add per-socket rate limiters for `message-send` (max 5 per 5s), `game_move`, `sync_canvas_stroke`, `trigger_soundboard` (retain 4s cooldown), and `join-queue`.
- **Express Security & Bans (`server/src/server.ts`, `server/src/bans.ts`):**
  - Add `helmet`, strict `CLIENT_ORIGIN` CORS allowlist, `16kb` JSON body limit, and `app.set('trust proxy', 1)`.
  - Implement `BanStore` interface + `InMemoryBanStore` keyed by `emailHash` with `reason`, `severity`, and `expiresAt`.
- **Legacy 3D Cleanup & Config:**
  - Delete `CampusWorld.ts`, `AuthModal.tsx`, `TopHUD.tsx`, `ZonePrompt.tsx`, `ChatHUD.tsx`; remove `three` and `@types/three` from `client/package.json`.
  - Add `.env.example` documenting all required and optional environment variables.

## Phase 2: Safety and Moderation (English, Malayalam Script, Manglish)
- **Layered Pipeline (`server/src/moderation/`):**
  - `normalize.ts`: lowercase, strip zero-width/control chars, Unicode NFKC, leetspeak/lookalike mapping, repeated-letter collapsing (dual-form), single-letter separator removal (`s.e.x`, `b o y`), and Malayalam script (`U+0D00–U+0D7F`) transliteration to Roman.
  - `canonical.ts`: Manglish phonetic canonicalizer (`aa->a`, `ee->i`, `oo->u`, `zh->l`, `th/dh->t`, `bh->b`, collapsed doubles, vowel reduction except initial).
  - `lexicon.ts` + `lexicon/*.json` (`sexual.json`, `solicitation.json`, `harassment.json`, `contact-bait.json`) + `lexicon/README.md`: canonicalized word-boundary matching (exact for `<= 4` chars, Levenshtein `<= 1` for longer terms), plus existing gender/contact/URL/handle regexes.
  - `context.ts`: per-user per-room sliding window of last 6 messages with time-decayed risk score and escalation detection.
  - `llm.ts`: optional LLM classifier (`MODERATION_LLM_ENABLED=true`, `ANTHROPIC_API_KEY`), strict JSON schema, 1.5s timeout, fail-closed on `severity >= 2` uncertainty, fail-open with logging on low-risk timeout, in-memory cache, zero PII sent.
  - `index.ts` + `server/src/moderation.ts` facade preserving existing exports.
- **Enforcement Ladder & Reports (`server/src/matchmaker.ts`, `server/src/server.ts`):**
  - Mild -> drop + warning + 1 strike; Repeat -> 30s cooldown then 10min; Explicit/solicitation -> end chat immediately, 24h ban on `emailHash`, neutral partner notice; 3rd serious offense or minor-related -> permanent ban + admin flag.
  - Report/Block attaches last 10 room messages (server-side, auto-purged after 7 days), exposed on `GET /api/admin/reports` with category and severity.
- **Neutral Copy & UX Safety:**
  - Replace romantic pseudonyms with neutral campus ones in `auth.ts` and `campusData.ts`.
  - Rename matchmaking copy to neutral wording ("Find a chat").
  - Add first-time Community Rules acknowledgement modal, "Skip this icebreaker", and "I'm uncomfortable" (no-penalty exit).
- **Tests:** 60+ test cases in `moderation.test.ts` covering benign English/Manglish/Malayalam-script, obfuscations, contact info, context escalation, false-positive checks, `normalize()`, `canonical()`, enforcement ladder, and ban expiry.

## Phase 3: GUI Redesign — "Clean Messenger"
- **Design System (`client/tailwind.config.js`, `client/src/index.css`):**
  - 8px spacing scale, neutral slate palette, `indigo-600` accent, semantic success/warning/danger tokens, `Inter` + `Noto Sans Malayalam` fonts, light/dark theme toggle (system default, `localStorage` persisted), `prefers-reduced-motion` support.
- **UI Primitives (`client/src/components/ui/`):**
  - `Button`, `IconButton`, `Card`, `Badge`, `Tabs`, `Modal`, `Toast`, `Skeleton`, `Avatar`, `Tooltip`.
- **Screens & Accessibility:**
  - Clean 2-step Landing (Email + OTP -> 12 tasteful avatars + nickname randomizer).
  - Slim top bar, main chat pane (grouped bubbles, day divider, confirm on Next/Skip, typing indicator, emoji picker, `aria-live` region, 4.5:1 contrast), collapsible side panel (mobile bottom sheet), calm queue state.
  - Restyle `Connect4Game`, `DoodleGame`, and `Soundboard` to the new design system.

## Phase 4: New Server-Authoritative Mini-Games
- **Pluggable Game Interface (`server/src/socketGameHandlers.ts`, `server/src/games/`):**
  - Common `IGameModule` interface (`start`, `handleMove`, `getState`, `end`) with `zod`-validated events, server-side timers/turn checks, mid-game disconnect handling, and confetti on completion.
  - Implement in order:
    1. Would You Rather / Compatibility Quiz (40+ campus-friendly items, 6-question round)
    2. Malayalam Cinema Emoji Guess (40+ items, English & Manglish canonicalized matching, 5 rounds)
    3. Trivia Duel (60+ questions across campus/KTU, cricket, movies, GK; best of 7, 15s timer)
    4. Typing Race (live progress, WPM & accuracy, server verification)
    5. Two Truths and a Lie (3 moderated statements, guess & swap roles)
    6. Word Chain (English & Manglish, 15s timer, no repeats, moderated)
    7. Tic-Tac-Toe & Rock-Paper-Scissors (best of 5)

## Phase 5: Quality, Docs, and Deploy
- **Integration Tests:** Vitest + `supertest` + `socket.io-client` covering OTP flow, authenticated socket join, matchmaking, strike ladder, ban expiry, and all games' happy paths.
- **Scripts & Deployment:** Update `package.json` (`dev`, `build`, `typecheck`, `test`), `Dockerfile`, `render.yaml`, `README.md`, `CHANGELOG.md`, and add in-app Privacy & Rules modal/page.
- **Final Verification:** Run typecheck, build, all tests, and end-to-end verification; write final report.
