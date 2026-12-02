# Campus Drift & Chat 🏎️💬

> An interactive 3D, physics-based, anonymous campus-only matchmaking & chat web application inspired by the iconic portfolio interface of **Bruno Simon**. Students drive a customizable toy car around a stylized low-poly campus to discover interactive glowing **Chat Lounges / Phone Booths**, where they are paired in real-time with anonymous campus peers.

---

## 🌟 Key Highlights & Architecture

### 1. Bruno Simon-Inspired 3D Interactive World
* **Orthographic Isometric Camera:** 45-degree isometric projection smoothly tracking the vehicle with soft directional lighting, ambient sky warmth, and baked shadow aesthetics.
* **Toy Car Physics Simulation:**
  - Acceleration, braking, reverse, dynamic steering with pivoting front wheels, suspension roll/pitch tilt, and drift friction mechanics.
  - Realistic Web Audio API synthesizer generating real-time engine revs, gear acceleration, drift tire skids, and zone chimes without external media dependencies.
  - Campus jump ramps with gravity and launch physics (`vy`).
  - Car reset functionality (`R` key) if the vehicle gets stuck.
* **Stylized 3D Low-Poly Campus:**
  - **Admin Clock Tower & Colonnade:** Multi-tier college main building with portico columns, arched entrance, and functional clock hands.
  - **Central Library:** Modern glass facade, entry steps, and low-poly open book sculpture in the courtyard.
  - **Engineering & Tech Labs:** Academic lab hall with rooftop solar arrays, communication antenna, and spinning radar dish.
  - **Open-Air Amphitheater:** Tiered concentric stepped outdoor seating.
  - **3 Interactive Chat Lounges / Phone Booths:**
    - `#1 Central Quad Lounge`
    - `#2 Library Tech Hub`
    - `#3 Night Owl Corner`
    - Features holographic rotating 3D beacons, pulsing ground rings, and proximity triggers.

---

### 2. Strict Authentication & College-Only Access
* **Institutional Domain Restriction:**
  - Authentication requires an institutional email strictly belonging to the authorized college domain (`@gecidukki.ac.in` or configurable via `ALLOWED_DOMAIN`).
  - Rejects any unauthorized domain (e.g. `@gmail.com`, `@yahoo.com`) with an explicit rejection card.
* **Zero PII Exposure & True Anonymity:**
  - The database and client peers **NEVER** receive or store the student's real name, email, roll number, or department.
  - Maps verified logins to an ephemeral session token and randomized pseudonym (e.g., `NeonRover #482`, `QuantumDrifter #77`, `GhostRider #91`) with a custom toy car color.
  - Resets pseudonyms and session metadata upon disconnection or session termination.

---

### 3. High-Precision Safety & Content Moderation Engine
* **Gender & Demographic Keyword Ban:**
  - Blocks exact tokens and isolated characters: `M`, `F`, `m`, `f`, `male`, `female`, `boy`, `girl`, `guy`, `lady`, `bro`, `sis`.
  - Blocks slang & bypass queries: `asl`, `a/s/l`, `gender?`, `m/f`, `f/m`, `f?`, `m?`, `ur gender`, `boy or girl`, `are you a girl/boy`.
  - Blocks leetspeak & obfuscated variations: `m4le`, `fem4le`, `b.o.y`, `g-i-r-l`, spaced `b o y`, `g i r l`, `m / f`.
* **Personal Contact Details Ban:**
  - Blocks Indian 10-digit formats (prefixes `+91`, `0`, spaces like `9 8 4 6 1 2 3 4 5 6`, hyphens).
  - Blocks spelled-out number sequences (`nine eight four six...`).
  - Blocks social handles & triggers: `@handle`, `insta`, `ig:`, `snap`, `snapchat`, `whatsapp`, `wa.me`, `telegram`, `t.me`, `discord`.
  - Blocks external URLs (`http`, `https`, `www.`, `.com`, `.in`, `.org`, etc.).
* **Filter Enforcement & Cooldowns:**
  - Violations are instantly dropped before emitting to Socket.IO.
  - Localized UI warning toast: *"To protect anonymity and community safety, sharing gender identifiers, contact info, or personal handles is prohibited."*
  - 3 infractions trigger an automatic **30-second cooldown lock**.
* **Safety Actions:**
  - **"Skip / Next Stranger" (ESC):** Instantly skips to the next peer and re-queues.
  - **"Report & Block" (🚫):** Instantly terminates the socket room, logs an incident report for moderator review, and guarantees the two users are **never paired together again**.

---

### 4. Text-Only Protocol
* Strict raw text payload (`max_length: 500` characters).
* Full XSS sanitization and HTML tag stripping.
* Strictly **NO** images, video feeds, audio notes, camera, microphone, or file attachments.
* Native unicode emoji picker support (`🏎️`, `🎓`, `⚡`, `📚`, `☕`, etc.).

---

## 🛠️ Project Structure

```
love/
├── server/
│   ├── src/
│   │   ├── auth.ts              # Institutional domain verification & pseudonym generator
│   │   ├── moderation.ts        # Regex & token blacklist filter engine
│   │   ├── moderation.test.ts   # 24/24 unit test suite for moderation rules
│   │   ├── matchmaker.ts        # FIFO pairing queue, mutual blocklist & report log
│   │   ├── server.ts            # Express REST API & Socket.IO real-time server
│   │   └── types.ts             # Server TypeScript interfaces
│   ├── package.json
│   └── tsconfig.json
├── client/
│   ├── src/
│   │   ├── audio/
│   │   │   └── soundEngine.ts   # Web Audio API procedural sound synthesizer
│   │   ├── components/
│   │   │   ├── AuthModal.tsx    # College domain auth & rejection modal
│   │   │   ├── TopHUD.tsx       # Live presence stats, car controls, sound toggle
│   │   │   ├── ZonePrompt.tsx   # Interactive chat lounge proximity banner
│   │   │   └── ChatHUD.tsx      # Radar scanner, glassmorphic chat overlay & safety actions
│   │   ├── world/
│   │   │   └── CampusWorld.ts   # Three.js 3D campus, toy car physics, lighting & camera
│   │   ├── App.tsx              # Main application coordinator
│   │   ├── main.tsx
│   │   ├── index.css            # Tailwind & glassmorphic styling
│   │   └── types.ts
│   ├── index.html
│   ├── vite.config.ts
│   ├── tailwind.config.js
│   └── package.json
├── package.json                 # Root orchestration scripts
└── README.md
```

---

## 🚀 Quick Start Guide

### Prerequisites
- Node.js (v18+)
- npm (v9+)

### Installation
From the root project directory:

```bash
# 1. Install server dependencies
cd server
npm install

# 2. Install client dependencies
cd ../client
npm install
```

### Running the Application

In terminal 1 (start the backend matchmaking server):
```bash
npm run dev:server
# Server runs on http://localhost:4000
```

In terminal 2 (start the 3D frontend client):
```bash
npm run dev:client
# Vite client runs on http://localhost:5173
```

### Testing Multi-User Anonymous Matching
1. Open `http://localhost:5173` in Browser Window 1.
2. Click **"Student A (Valid)"** (`student.cs@gecidukki.ac.in`) -> Enter 3D Campus.
3. Open `http://localhost:5173` in Browser Window 2 (or Incognito mode).
4. Click **"Student B (Valid)"** (`student.ec@gecidukki.ac.in`) -> Enter 3D Campus.
5. In either window:
   - Drive your toy car with `WASD` into any of the 3 glowing **Chat Lounges** and press `E` or `Space` (or click **"Hop in Booth"** in the top HUD).
   - In the second window, do the same.
6. The radar scanner will instantly pair both students in a private glassmorphic chat room with unique pseudonyms (e.g. `NeonRover #482` vs `GhostRider #91`)!

### Testing Strict Domain Rejection
- On the login screen, enter any non-institutional email (or click **"Test Rejection with Non-College Domain (@gmail.com)"**).
- The application will reject the attempt with an animated error:
  > *"Access Denied: Only institutional accounts from @gecidukki.ac.in are authorized."*

### Testing Moderation Blacklist
In any active chat, try typing:
- `m/f`, `asl`, `are you a boy or girl`, `m4le`, `b o y`
- `9846123456`, `+91-9846123456`, `9 8 4 6 1 2 3 4 5 6`
- `@instagram_user`, `insta: myhandle`, `https://google.com`

The message will be **instantly dropped**, an audio warning buzzer will play, and the localized community safety toast will guide the user. 3 consecutive strikes trigger a **30-second cooldown lock**.

---

## 🧪 Running the Moderation Test Suite
```bash
npm run test:moderation
```
Output:
```
Running Moderation Engine Benchmark...
Summary: 24/24 tests passed.
✅ ALL MODERATION RULES AND BYPASS CHECKS PASSED PERFECTLY!
```
