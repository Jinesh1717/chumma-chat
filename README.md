# Chumma Chat — Just chat.

An anonymous 1-to-1 real-time chat and mini-game web application featuring a low-poly 3D Idukki hills & arch dam hero scene and a Clean Messenger interface.

## Features
- **No Login, No Email, No Accounts:** Pick an avatar and nickname, pass the optional Cloudflare Turnstile check, and enter.
- **Abuse Prevention Without Login:** Cloudflare Turnstile entry gate (`POST /api/session`), `httpOnly` signed `chumma_session` and `chumma_device` cookies, salted `HMAC-SHA256` IP hashing (`ipHash`), per-IP and per-socket rate limits, `MAX_SOCKETS_PER_IP`, and shadow-banning.
- **5-Layer Moderation Pipeline:** Blocks sexual content, solicitation, harassment, gender probing, and contact sharing across English, Malayalam script (`U+0D00–U+0D7F`), and Manglish.
- **Low-Poly 3D Idukki Map & Connection Arc:** Deterministic `simplex-noise` heightfield terrain, central reservoir with animated waves, stylized Idukki arch dam, IST (`Asia/Kolkata`) time-of-day palettes, up to 60 live anonymous user pins, and a `QuadraticBezierLine` connection arc + camera dive on match—with an automatic 2D SVG/CSS fallback for low-end devices, `prefers-reduced-motion`, or "Reduce effects".
- **10 Server-Authoritative Mini-Games + Soundboard:** Would You Rather, Malayalam Cinema Emoji Guess, Trivia Duel, Typing Race, Two Truths & a Lie, Word Chain, Connect-4, Quick Doodle, Tic-Tac-Toe, Rock-Paper-Scissors, and a 6-sound shared soundboard.

## Setup & Scripts
```bash
npm --prefix server install
npm --prefix client install
cp .env.example .env
npm run dev
```

```bash
npm run typecheck
npm run build
npm test
```

## Environment Variables
See `.env.example`:
- `PORT` (default `4000`)
- `NODE_ENV` (`development` or `production`)
- `SERVER_SECRET` (HMAC-SHA256 signing secret, required in production)
- `ADMIN_TOKEN` (protects `GET /api/admin/reports`)
- `CLIENT_ORIGIN` (comma-separated CORS allowlist)
- `TURNSTILE_SITE_KEY`, `TURNSTILE_SECRET` (optional in dev; enforced in production when set)
- `MAX_SOCKETS_PER_IP` (default `3`)
- `MODERATION_LLM_ENABLED`, `ANTHROPIC_API_KEY` (optional Layer 5 LLM safety classifier)

## Moderation Architecture & Extending the Manglish Lexicon
1. **Normalize (`server/src/moderation/normalize.ts`):** NFKC, strip zero-width/control chars, Malayalam-to-Roman transliteration, leetspeak mapping, single-letter de-separation, repeated-char collapsing.
2. **Manglish Canonicalizer (`server/src/moderation/canonical.ts`):** Phonetic reduction (`aa->a`, `ee->i`, `oo->u`, `zh->l`, `th/dh->t`, `mp->mb`, collapsed doubles, internal vowel drop).
3. **Lexicon Matcher (`server/src/moderation/lexicon.ts`):** Categorized JSON lexicons (`sexual`, `solicitation`, `harassment`, `contact-bait`) with word-boundary matching and Levenshtein `<= 1` for longer terms. See `server/src/moderation/lexicon/README.md` for how Malayalam-speaking reviewers should extend them.
4. **Context Scoring (`server/src/moderation/context.ts`):** 6-message sliding window per user per room with time-decayed risk scoring.
5. **Optional LLM Classifier (`server/src/moderation/llm.ts`):** Runs only on uncertain elevated-risk windows when `MODERATION_LLM_ENABLED=true`, with a 1.5s timeout.

## How the 3D Map & Fallbacks Work
- `client/src/three/IdukkiMap.tsx` is lazy-loaded via `React.lazy`/`Suspense` with `dpr={[1, 1.5]}`, pauses when the browser tab is hidden, and runs only on the landing page and the match transition (the active chat pane has zero WebGL).
- Low-end devices (`hardwareConcurrency <= 4`, `deviceMemory <= 4`, WebGL unavailable, or `< 20 fps` during the 2-second probe), `prefers-reduced-motion`, or the "Reduce effects" toggle automatically switch to `IdukkiMap2DFallback.tsx`.

## References
- **mozzius/r3f-terrain** & **jsulpis/3d-terrain-r3f**: Simplex-noise heightfield generation in React Three Fiber.
- **1391819/interactive-low-poly-environment**: Low-poly flat-shaded look and vertex coloring.
- **vasturiano/three-globe (Arc Links)** & **GitHub Globe blog post**: Bezier-curve connection arcs, animated particle flow, and 3D-to-2D crossfade.
- **pmndrs/drei** (`QuadraticBezierLine`, `Billboard`, `Html`) and **jwagner/simplex-noise.js**.
- **Ryukyo/Kodokura**, **Kristopher-Jung/randomchat3d**, **pvalls/chat3D**, **new-dev0/minebox**: High-level structure for wrapping 3D scenes around real-time Socket.IO chat/mini-games.

## Privacy Statement
- **No accounts, no emails:** Raw email addresses are never collected or stored.
- **What is stored:** A random `deviceId` cookie and a salted `HMAC-SHA256` hash of your IP address (`ipHash`) in memory to enforce rate limits and bans.
- **Reports:** Report & Block attaches the last 10 room messages for moderator review (`GET /api/admin/reports` with `ADMIN_TOKEN`), automatically purged after **7 days**.


## Glass UI, Emoji Rain, 3D Mini-Games & Quality Presets (Phases 7–10)
- **Glass Design Tokens (`client/src/index.css`):** `.glass`, `.glass-strong`, `.glass-pill`, `.glass-grain`, `.glass-sheen` (rAF desktop cursor highlight), and `@supports not (backdrop-filter: blur(1px))` fallback.
- **Ambient Emoji Rain (`client/src/background/`):** Offscreen-sprite Canvas 2D rain using a strictly safe, fun emoji whitelist (`☕ 🎮 🎧 ✨ 🔥 😂 🙌 🎉 🍿 ⚡`), IST time-of-day weights, cursor repulsion, and FPS auto-scaling.
- **3D Game Stage & Adapters (`client/src/games3d/`):** ONE shared lazy-loaded R3F `<Canvas>` (`GameStage` via `LazyGameStage`, `dpr={[1, 1.5]}`) powering all 10 games + "Who starts?" coin flip + instanced `Confetti3D`, paired with pure state adapters (`adapters.ts`) and automatic 2D/accessible fallbacks.
- **Adaptive Quality (`client/src/lib/quality.ts`):** `Effects: Auto / High / Medium / Low / Off` persisted in `localStorage` (`chumma_quality_pref`), automatically respecting `prefers-reduced-motion`, hardware hints, and live FPS.
- **QA Checklist:** See [docs/QA.md](docs/QA.md).
