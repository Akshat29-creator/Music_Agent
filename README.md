# Music_Agent — CueClub ("The aux, handled.")

AI party-DJ web app that drops every track straight at its hook, crossfades endlessly on dual decks, and adapts live to your room in English or Hinglish.

## Architecture

```mermaid
flowchart LR
  UI["Next.js 15 App Router UI<br/>(Tailwind v4 · Framer Motion · GSAP)"] --> Store["Zustand Store"]
  Store --> Engine["TransitionEngine<br/>(rAF Equal-Power cos/sin Ramps)"]
  Worker["Web Worker Scheduler"] -->|"GO / Beat-Cut Tick"| Engine
  Engine --> Provider["PlayerProvider Interface"]
  Provider --> YT["YouTubeProvider<br/>(Dual Decks >= 200x113 + Ad-Guard)"]
  Provider --> SP["SpotifyProvider<br/>(Single-Deck Dip Only)"]
  UI --> Agent["/api/agent (Ollama / Claude Conductor)"]
  Agent --> Catalog["Supabase Postgres + RLS<br/>(tracks, hooks, telemetry, sets, requests)"]
  Agent --> YTData["YouTube Data API v3"]
  Guest["Crowd Mode (/crowd/[slug]) &<br/>Party Screen (/party/[slug])"] <-->|"Supabase Realtime"| Catalog
```

## Setup

1. Install dependencies:
   ```bash
   pnpm install
   ```
2. Copy `.env.example` to `.env.local` and fill in:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`
   - `SUPABASE_SECRET_KEY`
   - `YOUTUBE_API_KEY` (official YouTube Data API v3 key)
   - `OLLAMA_BASE_URL` / `OLLAMA_MODEL` / `OLLAMA_EMBED_MODEL`
3. Apply migrations in `supabase/migrations/` (`0001_initial_schema.sql` and `0002_realtime_and_rls.sql`).
4. Run locally:
   ```bash
   pnpm dev
   ```
5. Run quality gates & Ollama eval bake-off:
   ```bash
   pnpm lint
   pnpm typecheck
   pnpm test
   pnpm build
   pnpm test:e2e
   pnpm eval
   ```

## Known Limitations

- **iOS Second-Player Limits**: iOS Safari restricts simultaneous unmuted media playback across two `<video>`/`<iframe>` elements and may pause background audio when locked. Use desktop Chrome/Brave for full dual-deck overlapping blends; single-deck `dip` mode serves as fallback.
- **Background Playback & Tab Throttling**: Browsers throttle main-thread timers when tabs are hidden. Transition scheduling runs inside a Web Worker and reconciles playhead drift on `visibilitychange`, while Wake Lock keeps active screens awake where supported.
- **YouTube Terms & Pre-Roll Ads**: CueClub uses only the official YouTube IFrame Player API and Data API v3 (no scraping, downloading, or ad-blocking). If an ad plays on the cue deck, Ad-Guard holds the live song for up to 45s (`"Ad detected - holding current song"`). For the smoothest party experience, run in **Brave** or a signed-in **YouTube Premium** browser session.
- **Spotify Single-Player Mode**: The Spotify Web Playback SDK allows only one active playback stream per user account, so `SpotifyProvider` supports **dip** (fade-through-silence) transitions rather than overlapping dual-deck crossfades.
