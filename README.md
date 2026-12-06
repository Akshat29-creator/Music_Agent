# CueClub (`Music_Agent`) — *"The aux, handled."*

[![Next.js 15](https://img.shields.io/badge/Next.js-15.5-black?logo=next.js)](https://nextjs.org/)
[![React 19](https://img.shields.io/badge/React-19-149eca?logo=react)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.8-3178c6?logo=typescript)](https://www.typescriptlang.org/)
[![Tailwind CSS v4](https://img.shields.io/badge/Tailwind_CSS-v4-38bdf8?logo=tailwindcss)](https://tailwindcss.com/)
[![Supabase](https://img.shields.io/badge/Supabase-Postgres%20%2B%20Realtime-3ecf8e?logo=supabase)](https://supabase.com/)
[![Ollama](https://img.shields.io/badge/AI_DJ-Ollama%20%2F%20Claude-white)](https://ollama.com/)

![CueClub Banner](docs/images/cueclub-banner.jpg)

**CueClub (`Music_Agent`)** is an AI party-DJ platform built for Indian weddings, festive house nights, and late-night club sets. It curates multi-language playlists across **1,184+ YouTube Music tracks**, jumps directly to each song's chorus drop on `4/4` musical bars, crossfades endlessly across dual decks with equal-power and Bass-Swap curves, transforms the UI with **12 bespoke animated celebration scenes**, and gives every dance-floor guest a **zero-signup QR request booth**.

---

## Visual Tour Across Functions & Celebration Vibes

Selecting a wedding function or party mood re-themes the entire lighting rig, animated celebration decorations, foreground deck pulse rings, equalizer bars, and automatic Pro DJ transition curve.

### 0. Animated Showcase Hero (`/`) & Multi-Page Vibe Wizard (`/plan` → `/plan/languages` → `/plan/mix`)

| Mehendi Home Showcase (`/`) | After-Party Laser Home Preview (`/`) |
| :---: | :---: |
| ![Mehendi Home Showcase](docs/images/home-showcase.png) | ![After-Party Laser Home Showcase](docs/images/showcase-afterparty-home.png) |
| Carved floral Mandap pillars with hanging bells, draped marigold garlands, and rotating Henna Mandalas update live as you preview vibes. | Tapping **AFTER-PARTY** switches the entire homepage live to overhead DMX laser trusses, pulsing subwoofer towers, and cyan/acid beams. |

| Step 1: Vibe & Stage Lighting Selector (`/plan`) | Step 2: Multilingual Library (`/plan/languages?mood=haldi`) | Step 3: Booth & Energy Configurator (`/plan/mix?mood=baraat`) |
| :---: | :---: | :---: |
| ![Plan Vibe Selector](docs/images/plan-vibe.png) | ![Haldi Languages Selector](docs/images/plan-languages-haldi.png) | ![Baraat Booth Mix Configurator](docs/images/plan-mix-baraat.png) |
| Overhead DMX spotlights, mirror disco ball & real vibe scene thumbnails. | Brass Urli flower bowls, golden courtyard sunburst rays & all 8 language pickers. | Royal Chhatris, pulsing Dhol drums, spinning Charkhis, aerial fireworks & Auto-Cut settings. |

### 1. Celebration World Artworks & In-Console Previews

| Mehendi Courtyard Scene | Baraat & Sangeet Night | Diwali & Garba Courtyard | 2AM Club Laser Booth |
| :---: | :---: | :---: | :---: |
| ![Mehendi Artwork](public/images/vibe-mehendi.jpg) | ![Baraat Artwork](public/images/vibe-baraat.jpg) | ![Diwali Garba Artwork](public/images/vibe-diwali-garba.jpg) | ![After-Party Artwork](public/images/vibe-afterparty.jpg) |

| Mehendi — *Henna Mandala Lounge* (`/play`) | Baraat — *Dhol Procession Fireworks* (`/play`) |
| :---: | :---: |
| ![Mehendi Henna Lounge Console](docs/images/console-mehendi.png) | ![Baraat Fireworks Console](docs/images/console-baraat.png) |
| Draped marigold & jasmine canopy, Mandap filigree columns, counter-rotating Henna Mandalas, and a **24-bar vocal Pro-Blend** policy. | Royal crimson-gold garlands, staggered firework starburst bursts, Charkhi sparklers, Dhol drums, and crisp **drop-swap** cuts. |

### 2. Late-Night Club Console & Blend Strip

| After-Party — *2AM Laser Underground* (`/play`) | Interactive 20s Equal-Power Blend Strip |
| :---: | :---: |
| ![After-Party Club Console](docs/images/console-afterparty.png) | ![Multilingual DJ Setup Wizard](docs/images/wizard-mehendi.png) |
| Acid-lime & cyan DMX laser rig scanning over a perspective club grid with bass-swap drops. | Visual real-time crossfade simulation across Deck A & Deck B (`cos`/`sin` equal-power curves). |

### 3. Live QR Crowd Request Booth (`/crowd/[slug]`)

![QR Guest Crowd Request Page](docs/images/crowd-guest-mode.png)

Guests scan the DJ's auto-generated Cloudflare HTTPS or local Wi-Fi QR code with **zero login**:
- Inherits the active celebration theme (`Mehendi`, `Haldi`, `Baraat`, `Diwali`, `After-Party`, etc.) with a live theme switcher.
- Browse and filter **all 1,184+ songs** across all **8 language categories** (`ALL`, `HINDI`, `PUNJABI`, `MARATHI`, `HARYANVI`, `BHOJPURI`, `TAMIL / TELUGU`, `GARBA / GUJARATI`, `ENGLISH`) + vibe chips + instant live YouTube Data API v3 custom requests.
- Send **Fire** reactions, **Skip Votes**, **Upvotes**, and **Dedications** (`"For Rahul & Ananya!"`) directly to the host queue.

---

## Architecture & Core Systems

### Multi-Page Journey & Live Lighting Theme Flow (`flowchart TD`)

```mermaid
flowchart TD
  Home["/ Showcase Home (HomeShowcase)<br/>Live Vibe Light Preview · 4 Party Worlds · 20s Blend Demo"] -->|"START VIBE SELECTION"| Step1["/plan (PlanVibeStep)<br/>12 Moods · Hover DMX Trusses, Mandaps, Dhols & Lasers"]
  Step1 -->|"?mood=mehendi / haldi / baraat..."| Step2["/plan/languages (PlanLanguagesStep)<br/>Hindi, Punjabi, Marathi, Haryanvi, Bhojpuri, South, Garba, English"]
  Step2 -->|"?mood=...&langs=..."| Step3["/plan/mix (PlanMixStep)<br/>Era Filter · Energy Curve · resolveAutoCutPolicy()"]
  Step3 -->|"BUILD & DROP SET"| Booth["/play (DualDeckConsole + HeroStage)<br/>16-Bar Reactive EQ · Dual Decks · Queue · Fix Hook"]
  Booth <-->|"Live QR Link (?mood=...)"| Guest["/crowd/[slug] (CrowdGuestClient)<br/>Browse 1,184+ Tracks · All 8 Languages · Send Dedications"]
  Booth <-->|"Realtime Sync"| TV["/party/[slug]<br/>Big-Screen Party Visualizer"]
```

### System Architecture (`flowchart LR`)

```mermaid
flowchart LR
  UI["Next.js 15 App Router UI<br/>(Tailwind v4 · Framer Motion · GSAP)"] --> Store["Zustand Player Store"]
  Store --> Engine["TransitionEngine<br/>(rAF Equal-Power cos/sin & Bass-Swap Ramps)"]
  Worker["Web Worker Scheduler"] -->|"GO / Beat-Cut Tick"| Engine
  Engine --> Provider["PlayerProvider Interface"]
  Provider --> YT["YouTubeProvider<br/>(Dual Decks >= 200x113 + Ad-Guard)"]
  Provider --> SP["SpotifyProvider<br/>(Single-Deck Dip Fallback)"]

  UI --> Agent["/api/agent (NDJSON Stream)"]
  Agent --> Conductor["DJ Conductor<br/>(Ollama Qwen / Deterministic / Claude)"]
  Conductor --> Vectors["Embeddings + Mood Ranking + DJ Rules"]
  Vectors --> Repo["Catalog Repo<br/>(1,184 Tracks + Hook Priority)"]

  Repo <-->|"Sync & Storage"| Supabase["Supabase Postgres + RLS<br/>(tracks, hooks, telemetry, sets, requests)"]
  Repo <-->|"Local Docker Stack"| DockerPG["pgvector Postgres + Redis + Cloudflare Tunnel"]
  Conductor --> YTData["YouTube Data API v3<br/>(Search, Videos, Comment Chorus Extraction)"]
  Guest["Guest Booth (/crowd/[slug]) &<br/>Party TV (/party/[slug])"] <-->|"Supabase Realtime / Polling"| Supabase
```

### AI Set Planning, DJ Rules & Hook Priority Pipeline (`flowchart TD`)

```mermaid
flowchart TD
  Req["POST /api/agent<br/>(prompt, moodId, lane, langs, era, energyCurve)"] --> Gate["filterTracksByModeAndMood()<br/>Strict Language + Mood Tag + Safe-Mood Gate"]
  Gate --> Rank["rankTracksByVibe()<br/>Mood Playlist Index + YouTube Quality + Ollama Embeddings"]
  Rank --> Multi["balanceMultiLangTopPool()<br/>Round-robin multi-language interleaving"]
  Multi --> LLM["tryOllamaConduct() (2.5s timeout)<br/>Structured JSON track selection or deterministic fallback"]
  LLM --> Rules["buildRuleCompliantPlan()<br/>Camelot Wheel ±1 · BPM ±12%/±6% · Max 2 Same Artist · Energy Curve"]
  Rules --> Policy["resolveAutoCutPolicy() + resolveWinningHook()<br/>Priority: manual > curated > telemetry > llm_guess > fallback"]
  Policy --> Bars["computeBarAlignedCutWindow()<br/>Snap chorus window to 4/4 BPM musical phrases"]
  Bars --> Stream["Stream NDJSON Plan + Hydrated Tracks to Dual-Deck Console"]
```

### Dual-Deck Transition Engine & Ad-Guard State Machine (`stateDiagram-v2`)

```mermaid
stateDiagram-v2
  [*] --> Idle
  Idle --> PlayingLive: startSet() / cue + play on Deck A
  PlayingLive --> PreCueingNext: 50% hook elapsed -> mute cue Deck B & loadVideo
  PreCueingNext --> CueReady: CUED / buffered on next chorus start
  PreCueingNext --> AdHolding: Pre-roll ad detected on cue deck (mute cue)
  AdHolding --> CueReady: Ad finishes within 45s -> seek to hook start
  AdHolding --> PreCueingNext: Ad timeout -> fallback to next playable track
  CueReady --> Crossfading: Scheduler Beat-Cut GO tick
  Crossfading --> SwappedDecks: Equal-Power / Drop-Swap / Dip ramp completes
  SwappedDecks --> PlayingLive: Stop outgoing deck · advance index · emit telemetry
  PlayingLive --> Completed: End of queue reached
```

### Real-Time QR Crowd Mode & Live Deck Splicing (`sequenceDiagram`)

```mermaid
sequenceDiagram
  actor Host as Host DJ (/play)
  participant Origin as /api/host-origin & QR
  participant Tunnel as Cloudflare Tunnel / LAN
  actor Guest as Party Guest (/crowd/[slug])
  participant API as /api/crowd + SetsRepo
  participant Deck as TransitionEngine (Deck B)

  Host->>Origin: Generate QR URL (?mood=mehendi)
  Origin->>Tunnel: Prefer live HTTPS tunnel or LAN IPv4
  Guest->>API: Scan QR -> browse 1,184+ tracks by Language/Vibe
  Guest->>API: POST custom_request or catalog track + dedication
  API-->>Host: Poll / Supabase Realtime delivers pending request
  Host->>API: PATCH request status = "approved"
  Host->>Deck: replaceUpcomingAndRecue(approvedTrack)
  Deck-->>Guest: Party TV (/party/[slug]) & Now Playing update live
```

---

## All 12 Mood Worlds & Auto-Cut Policies

Each mood in [`src/lib/themes/mood-themes.ts`](src/lib/themes/mood-themes.ts) carries its own `visualVariant`, dual accents, panel surfaces, animated decorations in [`src/components/AmbientMoodBackdrop.tsx`](src/components/AmbientMoodBackdrop.tsx), and transition strategy in [`src/lib/player/auto-cut.ts`](src/lib/player/auto-cut.ts):

| Category | Mood ID | Label | Visual Variant & Scene Decorations | Auto-Cut Strategy & Default Flow |
| :--- | :--- | :--- | :--- | :--- |
| **Shaadi** | `mehendi` | **MEHENDI** | `mehendi-henna` — Marigold/jasmine canopy, Jharokha filigree arches, twin rotating Henna Mandalas | Warm 24-bar vocal `pro-blend` (`build`, `[5..8..6]`) |
| **Shaadi** | `haldi` | **HALDI** | `haldi-marigolds` — Saffron courtyard sunburst rays, swaying floral garlands, drifting petals | Beat-locked 16-bar dhol hook transition (`peak`, `[7..9..7]`) |
| **Shaadi** | `sangeet` | **SANGEET** | `sangeet-spotlights` — Fairy-light Jhalar curtains, sweeping stage spotlights, diamond bokeh | Bar-quantized choreo hook EQ blend (`peak`, `[6..10..8]`) |
| **Shaadi** | `cocktail` | **COCKTAIL** | `cocktail-bubbles` — Crystal curtain fairy lights, prismatic sparkles, rising champagne bubbles | Silky 20-bar groove filter & bass-swap (`build`, `[5..9..7]`) |
| **Shaadi** | `baraat` | **BARAAT** | `baraat-fireworks` — Multi-burst sky fireworks, rising Anarkali spark fountains, Dhol shockwaves | Drop-aligned bass-swap & 4-bar slam (`bangers`, `[9..10..9]`) |
| **Shaadi** | `after-party` | **AFTER-PARTY** | `afterparty-lasers` — 5-beam acid-lime/cyan club laser matrix + perspective cyber floor grid | Club `drop-swap` straight to chorus peak (`bangers`, `[8..10..7]`) |
| **Party** | `house-party` | **HOUSE PARTY** | `houseparty-equalizer` — Strobe ceiling bulbs, dual subwoofer ripples, neon confetti | High-energy 16-bar peak chorus mix (`peak`, `[6..10..8]`) |
| **Party** | `diwali` | **DIWALI NIGHT** | `diwali-diyas` — Lotus Rangoli mandala, 4 floating sky lanterns (*Akash Kandil*), 8 flickering earthen Diyas | Festive sing-along hook blend (`peak`, `[6..10..7]`) |
| **Party** | `garba` | **GARBA & DANDIYA** | `garba-mandala` — Kutch Bandhani toran flags, double-layer Bandhani wheels, swinging Dandiya sticks | Nonstop 8-bar folk cadence lock (`bangers`, `[8..10..8]`) |
| **Party** | `gym` | **GYM / PR SET** | `gym-pulse` — High-velocity crimson kinetic light streaks & slam shockwave ring | Zero-intro drop slam at peak energy (`bangers`, `[9..10..9]`) |
| **Party** | `road-trip` | **ROAD TRIP** | `roadtrip-horizon` — Starry constellation, mountain highway skyline, gliding light trails | Breezy 24-bar sing-along glide (`build`, `[5..7..5]`) |
| **Party** | `chill-dinner` | **CHILL DINNER** | `chill-candles` — Warm Edison bistro bulbs & flickering pillar candlelight glow | Velvet 32-bar harmonic vocal fade (`chill`, `[3..5..3]`) |

---

## Routes, API Endpoints & Project Structure

<details>
<summary><strong>Click to expand App Routes, API Surface & Folder Tree</strong></summary>

### Pages (`src/app/`)
- `/` — Animated showcase hero with live vibe lighting preview, 4 Celebration Worlds gallery & 20s blend strip (`HomeShowcase`)
- `/plan` — Step 1: Occasion & Vibe selector (`PlanVibeStep`) with live DMX lighting, mandaps & stage obstacles
- `/plan/languages` — Step 2: Multilingual library selector hydrated with chosen mood lighting (`PlanLanguagesStep`)
- `/plan/mix` — Step 3: Crowd Era, Energy Curve & Auto-Cut configurator (`PlanMixStep`) launching `/play`
- `/play` — Dual-deck AI DJ booth, interactive queue, Hook/Reviews bar, QR Crowd panel, and Dev Telemetry
- `/s/[slug]` & `/s/[slug]/opengraph-image` — Shareable saved DJ set replay & social OG card
- `/crowd/[slug]` — Zero-signup QR Guest Request floor (`1,184+` songs, all 8 languages, mood switcher, custom YT requests)
- `/party/[slug]` — Big-screen TV Party Floor visualizer & live fire/dedication ticker
- `/studio` — Hook Studio for inspecting YouTube cues, A/B testing transitions, and saving exact `manual` chorus points
- `/songs` & `/songs/[lane]` — 21 pre-rendered SEO party song lists (`diwali-party-songs`, `punjabi-wedding-songs`, `hindi-dance-songs`, `english-edm-songs`, etc.)

### API Endpoints (`src/app/api/`)
- `POST /api/agent` — Streams NDJSON DJ set plan (`conductSetPlan`)
- `GET /api/catalog` | `POST /api/catalog/import` | `POST /api/catalog/harvest` — Filter catalog, sync Supabase + local JSON store, harvest new playlists
- `GET /api/hooks` | `POST /api/hooks` — Read hook history or save verified `manual` chorus windows
- `GET /api/crowd` | `POST /api/crowd` | `PATCH /api/crowd` — Fetch set/requests, submit track/custom requests & reactions, moderate approvals
- `GET /api/sets` | `POST /api/sets` | `GET / PATCH /api/sets/[slug]` — Persist & update set state
- `GET /api/host-origin` — Resolve live Cloudflare Quick Tunnel HTTPS URL or LAN IPv4 for mobile QR scanning
- `GET /api/youtube/reviews` & `POST /api/youtube/verify` — Mood approval reviews & embeddability checks
- `POST /api/telemetry` & `GET /api/cron/telemetry` — Playback telemetry collection & 20-session chorus confidence promotion

### Core Modules & Database
- `src/lib/player/` — `transition-engine.ts`, `youtube-provider.ts`, `spotify-provider.ts`, `auto-cut.ts`, `scheduler.ts`, `ad-guard.ts`, `demo-tracks.ts`
- `src/lib/agent/` — `conductor.ts`, `dj-rules.ts`, `selector.ts`, `embeddings.ts`, `schemas.ts`
- `src/lib/themes/mood-themes.ts` — 12 mood themes & 21 song-list definitions
- `supabase/migrations/` — `0001_initial_schema.sql`, `0002_realtime_and_rls.sql`, `0003_track_quality_metrics.sql`
- `scripts/` — `polish-mood-playlists.mjs`, `upgrade-dj-intelligence.mjs`, `eval-conductor.mjs`

</details>

---

## Setup & Development

### 1. Prerequisites & Environment
1. Install Node.js 22+ and `pnpm`.
2. Install dependencies:
   ```bash
   pnpm install
   ```
3. Copy `.env.example` to `.env.local` and configure:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`
   - `SUPABASE_SECRET_KEY`
   - `YOUTUBE_API_KEY` *(official YouTube Data API v3 key)*
   - `OLLAMA_BASE_URL` / `OLLAMA_MODEL` / `OLLAMA_EMBED_MODEL` *(optional local AI conductor; falls back deterministically when offline)*
   - `ANTHROPIC_API_KEY` *(optional cloud conductor fallback)*
4. Apply Supabase SQL migrations in [`supabase/migrations/`](supabase/migrations/):
   - `0001_initial_schema.sql`
   - `0002_realtime_and_rls.sql`
   - `0003_track_quality_metrics.sql`

### 2. Run Locally (Direct or Docker Stack)

**Option A — Standard Next.js Dev Server:**
```bash
pnpm dev
```

**Option B — Full Local Docker Stack (Postgres + pgvector, Redis, Web & Cloudflare QR Tunnel):**
```bash
docker compose up -d
```
Exposes `cueclub-web` on port `3000`, `cueclub-postgres` (`pgvector:pg16`) on port `5433`, `cueclub-redis` on port `6380`, and `cueclub-tunnel` metrics on `127.0.0.1:20241` for automatic mobile HTTPS QR scanning.

### 3. Quality Gates, Tests & Catalog Scripts

```bash
pnpm lint       # ESLint checks across src/ and tests/
pnpm typecheck  # Strict TypeScript (tsc --noEmit)
pnpm test       # Vitest unit suite (47 tests across 11 files)
pnpm build      # Production Next.js build across all 37 routes
pnpm test:e2e   # Playwright end-to-end suite (8 browser specs)
pnpm eval       # Ollama vs deterministic conductor bake-off
```

To refresh playlists, harvest flagship DJ tracks with comment chorus extraction, and rebuild local vector embeddings:
```bash
node scripts/polish-mood-playlists.mjs --harvest-flagship --with-comments
node scripts/upgrade-dj-intelligence.mjs --embed-only
```

---

## Known Limitations

- **iOS Safari Dual-Audio Constraints**: iOS Safari restricts simultaneous unmuted playback across two `<video>` / `<iframe>` elements and pauses audio when locked. Use desktop Chrome/Brave for continuous overlapping dual-deck crossfades; single-deck `dip` transitions act as fallback.
- **Browser Tab Throttling**: Browsers throttle main-thread `setTimeout` timers in background tabs. Beat-cut ticks run in a dedicated Web Worker and reconcile playhead drift on `visibilitychange`, supported by Screen Wake Lock when active.
- **YouTube Terms & Pre-Roll Ads**: CueClub uses strictly the official YouTube IFrame Player API and YouTube Data API v3 (zero audio downloading, ripping, or ad-blocking). If a pre-roll ad triggers on the cued deck, **Ad-Guard** holds the live track cleanly for up to 45s (`"Ad detected - holding current song"`). Brave or a signed-in **YouTube Premium** session gives the cleanest club playback.
- **Chorus Cue Transparency (`manual` vs `llm_guess` vs `fallback`)**: Because raw audio files are never downloaded from YouTube, non-commented tracks use bar-aligned structural chorus estimates (`fallback`, visibly labeled `unverified`) alongside 60+ comment-extracted cues (`llm_guess`) until confirmed by a DJ in **Hook Studio** (`/studio`).
- **Spotify Single-Stream Policy**: The Spotify Web Playback SDK allows one active playback stream per user account, so `SpotifyProvider` executes smooth **dip** transitions (fade out -> swap -> fade in) instead of overlapping dual-deck blends.
