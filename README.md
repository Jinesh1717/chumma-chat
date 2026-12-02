# Chumma Chat — Just chat.

An anonymous 1-to-1 real-time chat and mini-game web app with a low-poly 3D Idukki hills & arch dam hero scene.

## Features
- **No Login, No Email, No Accounts:** Pick an avatar and nickname, pass the Turnstile gate (when configured), and enter.
- **Abuse Prevention Without Login:** Cloudflare Turnstile entry gate, `httpOnly` signed session & device cookies, salted IP HMAC hashing, per-IP/per-socket rate limits, `MAX_SOCKETS_PER_IP`, and shadow-banning.
- **5-Layer Moderation Pipeline:** Protects users from sexual content, solicitation, harassment, gender probing, and contact sharing across English, Malayalam script (`U+0D00–U+0D7F`), and Manglish.
- **Clean Messenger UI + 3D Idukki Hero:** Light and dark themes, Framer Motion shared-element transitions, odometer counters, CSS 3D tilt cards, and a low-poly 3D Idukki map with a 2D SVG/CSS fallback.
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
See `.env.example`: `PORT`, `NODE_ENV`, `SERVER_SECRET`, `ADMIN_TOKEN`, `CLIENT_ORIGIN`, `TURNSTILE_SITE_KEY`, `TURNSTILE_SECRET`, `MAX_SOCKETS_PER_IP`, `MODERATION_LLM_ENABLED`, `ANTHROPIC_API_KEY`.

## Privacy Statement
- **No accounts, no emails:** Raw emails are never collected or stored.
- **What is stored:** A random `deviceId` cookie and a salted `HMAC-SHA256` hash of the IP address (`ipHash`) in memory to enforce rate limits and bans.
- **Reports:** Report & Block attaches the last 10 room messages for moderator review (`GET /api/admin/reports` with `ADMIN_TOKEN`), automatically purged after **7 days**.
