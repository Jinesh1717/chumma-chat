# Chumma Chat — QA & Verification Checklist

## 1. Glass Design Language & Ambient Emoji Rain (Phase 7)
- [ ] Light and dark themes render `.glass`, `.glass-strong`, `.glass-pill`, `.glass-grain`, and `.glass-sheen` cleanly with readable contrast.
- [ ] Desktop cursor movement updates `--sheen-x` / `--sheen-y` smoothly; disabled on touch devices and when `reduce-effects` is active.
- [ ] Canvas 2D falling emoji rain renders strictly whitelisted friendly/fun emojis (zero suggestive/romantic emojis), pauses on `document.hidden`, and halves density while `is3DMapActive` is true.
- [ ] Emoji bursts trigger on match and clean reactions; FPS auto-probe scales down or disables rain if FPS drops below thresholds.

## 2. Glass Conversation Window (Phase 8)
- [ ] Centered `max-w-[960px]` glass chat card with glowing partner avatar ring and mini Idukki link arc.
- [ ] Grouped message bubbles, hover/tap timestamps, `sending` / `delivered` ack checkmarks, and 2.2x emoji-only styling (1–3 emojis).
- [ ] Synced message reactions (`👍 😂 🔥 🎉 🙌`) via Socket.IO `message_reaction` with server validation.
- [ ] Floating glass composer: auto-grow textarea (max 4 lines), 500-char counter near limit, categorized/searchable emoji picker, 3 suggested icebreaker chips on empty chat, `>300` message windowing, and "New messages" scroll pill.

## 3. 3D Mini-Games & Soundboard (Phase 9)
- [ ] All 10 games share ONE lazy-loaded R3F `<Canvas>` (`GameStage` via `LazyGameStage`) with `dpr={[1, 1.5]}`, transparent background, and hidden-tab pause.
- [ ] Every 3D board has accessible DOM controls alongside it and an automatic 2D/CSS fallback when WebGL is unavailable or effects are reduced.
- [ ] Connect-4 3D discs drop with bounce + winning highlight + 3D confetti; Doodle shows 3D easel + clue tiles above the 2D drawing canvas; ExtraGames (WYR, Emoji Cinema, Trivia, Typing Race, Two Truths, Word Chain, Tic-Tac-Toe, RPS) and "Who starts?" Coin Flip animate smoothly.
- [ ] Soundboard pads tilt in 3D, depress with spring physics, pulse when active, and enforce a 4-second radial cooldown.

## 4. Adaptive Quality & Safety (Phase 10)
- [ ] Top-bar `Effects: Auto / High / Medium / Low / Off` selector persists in `localStorage` (`chumma_quality_pref`) and drives glass blur, emoji rain, 3D games, and animations.
- [ ] Zero occurrences of old domain (`gecidukki`), no login/email required, and all moderation/integration/client unit tests pass.
