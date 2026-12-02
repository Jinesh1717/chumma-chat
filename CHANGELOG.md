# Changelog

## Phase 1: Security & Auth
- Replaced instant email login with 2-step 6-digit OTP verification (`POST /api/auth/request-otp`, `POST /api/auth/verify-otp`) using salted `HMAC-SHA256` hashes, 10-minute expiry, 5-attempt cap, and `nodemailer` SMTP delivery (dev console fallback).
- Gated dev quick-login UI and `/api/auth/dev-verify` behind `import.meta.env.DEV` / `NODE_ENV !== 'production'`.
- Protected `GET /api/admin/reports` with constant-time `ADMIN_TOKEN` verification.
- Hardened Socket.IO with handshake session-token authentication, `zod` payload validation on all events, and per-socket sliding-window rate limits.
- Added `helmet`, strict `CLIENT_ORIGIN` CORS allowlist, `16kb` JSON body limit, `trust proxy`, `.env.example`, and `InMemoryBanStore` keyed by `emailHash`.
- Deleted legacy 3D WebGL files and removed `three` / `@types/three`.

## Phase 2: Layered Safety & Moderation
- Implemented 5-layer moderation pipeline under `server/src/moderation/` (`normalize.ts`, `canonical.ts`, `lexicon.ts`, `context.ts`, `llm.ts`) with Malayalam-to-Roman transliteration and Manglish phonetic canonicalization.
- Added `server/src/moderation/lexicon/*.json` starter lexicons and `README.md`.
- Implemented the enforcement ladder: mild strikes (30s -> 10m cooldown), 24h bans on explicit/solicitation content, and permanent bans on 3rd serious offense or minor-related content.
- Attached last 10 room messages to reports with 7-day automatic purge.
- Neutralized pseudonyms and copy ("Find a chat"), added first-time Community Rules modal, "Skip this icebreaker", and "I'm uncomfortable" penalty-free exit.
- Expanded `moderation.test.ts` to 60 message cases plus unit tests.

## Phase 3: Clean Messenger GUI Redesign
- Replaced dark-crimson glassmorphism with a neutral slate + `indigo-600` Clean Messenger design system, `Inter` + `Noto Sans Malayalam` fonts, light/dark theme toggle (`localStorage`), and `prefers-reduced-motion` support.
- Created reusable UI primitives in `client/src/components/ui/`.
- Redesigned `LandingEntrance`, `Lounge`, `Connect4Game`, `DoodleGame`, and `Soundboard` with grouped messages, day divider, calm queue state, reconnect toast, mobile bottom sheet, and ARIA live regions.

## Phase 4: Server-Authoritative Mini-Games
- Added `IGameModule` interface and 8 new server-authoritative games under `server/src/games/`: Would You Rather, Malayalam Cinema Emoji Guess, Trivia Duel, Typing Race, Two Truths & a Lie, Word Chain, Tic-Tac-Toe, and Rock-Paper-Scissors.
- Added unified `ExtraGameView` client component and 10-game picker in `Lounge.tsx`.

## Phase 5: Quality, Docs & Deploy
- Added `server/src/integration.test.ts` covering OTP flow, admin auth, Socket.IO handshake auth, matchmaking, strike ladder, reports, and game happy paths.
- Updated `package.json` (`dev`, `build`, `typecheck`, `test`), `Dockerfile`, `render.yaml`, `README.md`, and added an in-app Privacy & Rules modal.
