# Changelog

## Chumma Chat v2.1.0
### Phase 0: Rebrand & Cleanup
- Rebranded the application to **Chumma Chat** ("Just chat.").
- Removed all email/OTP verification, college domain restrictions, and legacy references (`server/src/auth.ts` replaced by `server/src/session.ts`).
- Neutralized all pseudonyms and UI copy.

### Phase 1: Abuse Prevention Without Login
- Added Cloudflare Turnstile verification on `POST /api/session` (dev/unset secret bypass with warning).
- Added `httpOnly` signed `chumma_device` and `chumma_session` cookies (`cookie-parser`), salted IP HMAC hashing (`ipHash`), `MAX_SOCKETS_PER_IP` (default `3`), global/session rate limits, and shadow-banning in `matchmaker.ts`.

### Phase 2: Moderation & Device-Ban Alignment
- Routed all moderation, strike-ladder cooldowns, 24h/permanent bans, and shadow-bans through `deviceId` and `ipHash`.

### Phase 3: Clean Messenger Motion System
- Added `OdometerCounter`, `TiltCard` (CSS 3D tilt + cursor glow), `useReduceEffects`, shared-element `layoutId="user-avatar"` transition, spring message enter animations, and `soundEngine` cues (`playWhoosh`, `playLinkClick`, `playChime`, `triggerHaptic`).

### Phase 4: Idukki Low-Poly 3D Map & First-Connection Animation
- Built lazy-loaded `client/src/three/` (`IdukkiMap`, `IdukkiTerrain`, `UserPins`, `ConnectionArc`, `terrainMath`, `IdukkiMap2DFallback`) and `useConnectionSequence` state machine (`idle -> queue -> matched -> linking -> diving -> chat -> ended`).
- Added IST (`Asia/Kolkata`) dawn/day/dusk/night palettes, stylized Idukki arch dam, reservoir waves, instanced trees, night fireflies, live anonymous `presence-pins`, and automatic 2D fallback.

### Phase 5 & 6: Games Polish, Tests & Docs
- Applied `TiltCard` to all 10 server-authoritative mini-games.
- Updated `server/src/integration.test.ts` (including Turnstile dev bypass, signed cookies, shadow-ban isolation, strike ladder, and games), `THIRD_PARTY.md`, `README.md`, `Dockerfile`, and `render.yaml`.

## v2.0.0 (Earlier)
- Implemented 5-layer moderation pipeline, Clean Messenger UI primitives, and 8 new server-authoritative mini-games.


### Phase 7: Glass Design Language & Animated Emoji Background
- Added glassmorphism CSS tokens/utilities (`.glass`, `.glass-strong`, `.glass-pill`, `.glass-grain`, `.glass-sheen`, `@supports` fallback, `.reduce-effects`), `useGlassSheen`, and `<AmbientBackground />` with offscreen-sprite Canvas 2D falling emoji rain, FPS auto-scaling, and IST weights.
- Added server-side emoji sequence & bait moderation (`server/src/moderation/emoji.ts`, `lexicon/emoji.json`) with unit tests.

### Phase 8: Glass Conversation Window
- Redesigned `Lounge.tsx` around a centered `max-w-[960px]` `.glass-strong` chat card with glowing partner avatar ring, mini Idukki link arc, memoized `MessageRow` (grouped bubbles, delivery acks, 2.2x emoji-only, synced Socket.IO reactions `👍 😂 🔥 🎉 🙌`), `ChatThread` (>300 windowing, icebreaker chips, scroll pill), and `ChatComposer` (auto-grow, searchable emoji picker, `visualViewport` support).

### Phase 9: 3D Mini-Games & Soundboard
- Built ONE shared lazy-loaded R3F `<Canvas>` (`client/src/games3d/GameStage.tsx`, `LazyGameStage.tsx`), `Confetti3D`, `gameJuice.ts`, pure state adapters (`adapters.ts`), all 10 3D game scenes + 3D coin flip, and 3D-tilting glass `Soundboard` pads with 4s radial cooldown.

### Phase 10: Adaptive Quality Manager, Tests & Docs
- Added `client/src/lib/quality.ts` (`auto`/`high`/`medium`/`low`/`off` persisted in `localStorage`) and top-bar quality selector in `Lounge.tsx`.
- Added `client/src/lib/client.test.ts` (`npm run test:client`), `docs/QA.md`, and updated `README.md` / `CHANGELOG.md`.
