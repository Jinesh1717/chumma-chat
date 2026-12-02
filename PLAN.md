# Chumma Chat — Implementation Plan

## Phase 0: Rebrand & Cleanup
- Remove all occurrences of the old college domain, `ALLOWED_DOMAIN`, `institutional`, `college email`, `campus-only`, `DOMAIN_REJECTED`, and email/OTP auth from code, config, docs, and tests.
- Rebrand product to **Chumma Chat** ("Just chat.") in `client/index.html`, `package.json`, `server/package.json`, `client/package.json`, `README.md`, `Dockerfile`, and UI components (keep deployment IDs in `render.yaml` / `firebase.json` intact and document manual rename steps).
- Rename `server/src/auth.ts` -> `server/src/session.ts`; remove email/OTP verification endpoints and UI; replace any remaining college/campus-only copy with neutral "Chumma Chat" copy; ensure neutral pseudonyms (`QuietBanyan #482`, `CanteenCrew #217`, `MistyHill #309`, `ChaiSquad #118`).
- Verify grep for the old domain string returns zero matches.

## Phase 1: Abuse Prevention Without Login
- Install `cookie-parser` + `@types/cookie-parser` on server.
- Entry gate (`POST /api/session { nickname, avatar, turnstileToken }`):
  - Verify Cloudflare Turnstile token via `https://challenges.cloudflare.com/turnstile/v0/siteverify` when `NODE_ENV === 'production'` and `TURNSTILE_SECRET` is set (skip in dev/unset with console warning).
  - Issue/read `deviceId` (random UUID) stored in an `httpOnly`, `sameSite: 'lax'` cookie (and mirrored in `localStorage` via response if needed) + signed `chumma_session` cookie (`HMAC-SHA256` with `SERVER_SECRET` containing `sessionId`, `deviceId`, `pseudonym`, `avatarColor`, `avatarEmoji`).
  - Hash client IP with `HMAC-SHA256(ip, SERVER_SECRET)` (`ipHash`, never store raw IPs).
- Rate limits & socket caps:
  - `express-rate-limit` on `/api/session` and all `/api/*` routes.
  - Per-socket rate limits on `message-send` (5 per 5s), `join-queue`, `game_move`, `game_action`, `sync_canvas_stroke`, `trigger_soundboard` (4s cooldown).
  - `MAX_SOCKETS_PER_IP` (default `3`) enforced in Socket.IO handshake.
- Socket.IO auth & validation:
  - Authenticate handshake via signed `chumma_session` cookie or `socket.handshake.auth.sessionToken`.
  - Validate every incoming event with `zod`; drop invalid payloads and count repeated ones as strikes.
- Shadow-ban & Ban store:
  - `BanStore` (`get`, `set`, `expire` / `listBans`) keyed by `deviceId` and `ipHash`.
  - Shadow-banning in `matchmaker.ts`: after repeated serious offenses, `shadowBanned` devices only match with other `shadowBanned` devices without notification.
- Update `.env.example` (`PORT`, `SERVER_SECRET`, `ADMIN_TOKEN`, `CLIENT_ORIGIN`, `TURNSTILE_SITE_KEY`, `TURNSTILE_SECRET`, `MAX_SOCKETS_PER_IP`, `MODERATION_LLM_ENABLED`, `ANTHROPIC_API_KEY`).

## Phase 2: Moderation & Device-Ban Alignment
- Align `server/src/moderation/`, `matchmaker.ts`, and `server.ts` with `deviceId` + `ipHash` (no `emailHash` or emails).
- Ensure 5-layer pipeline (`normalize`, `canonical`, `lexicon`, `context`, `llm`), enforcement ladder (mild -> 30s -> 10m; explicit/solicitation -> immediate end + 24h device/IP ban + neutral notice; 3rd serious or minors -> permanent ban + admin flag + shadow-ban option), 10-message report transcripts (7-day purge), Community Rules card, "Skip this icebreaker", and "I'm uncomfortable" all pass 60+ moderation tests.

## Phase 3: Design System ("Clean Messenger", Animated)
- Keep Clean Messenger tokens (`Inter`, `Noto Sans Malayalam`, slate + `indigo-600`, light/dark toggle, `prefers-reduced-motion`, 4.5:1 contrast, ARIA live region).
- Add Motion system (Framer Motion springs, 150–300ms):
  - Shared-element `layoutId="user-avatar"` transition from landing to chat header.
  - Message enter animations with subtle send flourish.
  - Odometer-style rolling counters for online / queue / active chats.
  - Cursor glow / hover depth and CSS 3D tilt on game cards and buttons.
  - Haptic vibration (`navigator.vibrate`) on match/win where supported, synced with `soundEngine` cues.
  - "Reduce effects" toggle in settings/header.

## Phase 4: Idukki Low-Poly 3D Map & First-Connection Animation
- Install `three`, `@types/three`, `@react-three/fiber`, `@react-three/drei`, `simplex-noise` in `client/`.
- Build modular components in `client/src/three/`:
  1. `IdukkiTerrain.tsx`: seeded `simplex-noise` heightfield (`~96x96` segments), valley, dark ridge, vertex colors by height, `flatShading`, reservoir water with subtle vertex waves, stylized concrete arch dam with pulsing beacon, instanced low-poly trees (`< 400`), drifting clouds, IST (`Asia/Kolkata`) dawn/day/dusk/night palettes + night fireflies.
  2. `UserPins.tsx`: up to 60 glowing pins at deterministic non-water/non-peak terrain coordinates from anonymous session seed; own pin with accent ring + billboard avatar emoji; spring fade in/out.
  3. `ConnectionArc.tsx`: `QuadraticBezierCurve3` / `TubeGeometry` or `drei` `QuadraticBezierLine` growing from your pin to partner's pin over ~1.2s with traveling particles (`curve.getPoint(t)` in `useFrame`) and terrain shockwave ring.
  4. `IdukkiMap.tsx` + `useConnectionSequence.ts`: state machine (`idle -> queue -> matched -> linking -> diving -> chat -> ended`), ~3.5s first match / ~1.8s subsequent, Escape/Skip cuts to chat immediately, lazy-loaded via `React.lazy`/`Suspense`, `dpr={[1, 1.5]}`, hidden-tab pause, geometry/material disposal.
  5. `IdukkiMap2DFallback.tsx`: SVG/CSS parallax Idukki hills + animated pins + Framer Motion arc when WebGL unavailable, low-end device (`hardwareConcurrency <= 4`, `deviceMemory <= 4`, or FPS probe), `prefers-reduced-motion`, or "Reduce effects" enabled.
- Server broadcasts lightweight anonymous `presence-pins` (array of `{ seed }` only, max 60, no nickname/deviceId) and includes `mySeed` & `partnerSeed` in `matched`.
- Add `playWhoosh()`, `playLinkClick()`, `playChime()` cues to `soundEngine.ts`.

## Phase 5: Mini-Games Polish
- Add CSS 3D tilt animated game-picker cards in `Lounge.tsx` and verify all 10 server-authoritative games work with `deviceId`/signed-session auth.

## Phase 6: Quality, Docs & Deploy
- Update `server/src/integration.test.ts` (or Vitest suite) to test: `/api/session` with & without Turnstile (dev bypass), rate limits, max sockets per IP, authenticated socket join, matchmaking, strike ladder, ban expiry, shadow-ban matching, game happy paths, and `useConnectionSequence` state machine.
- Update `Dockerfile`, `render.yaml`, `README.md`, `CHANGELOG.md`, `THIRD_PARTY.md`, and in-app Rules & Privacy modal.
- Final verification: grep for the old domain string (0 matches), `npm run typecheck`, `npm run build`, `npm test`.
