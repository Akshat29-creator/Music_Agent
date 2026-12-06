# Rules
- TypeScript strict, no `any`, Zod-validate every boundary (API, DB, LLM output).
- UI never calls YouTube/Spotify directly. Everything goes through the PlayerProvider interface.
- Transition timing runs in a Web Worker; volume ramps run in requestAnimationFrame.
- Animate transform/opacity only. Honor prefers-reduced-motion. Target 60fps and Lighthouse 90+.
- Never fabricate hook timestamps. Unknown = status "unverified" + fallback window.
- No scraping of YouTube pages, no audio downloading, no ad-blocking code. Use the official IFrame API and Data API only.
- Keep the YouTube player visible (min 200x113). No hidden or audio-only embeds.
- After each phase: lint, typecheck, unit tests, a Playwright smoke test, then a short report. Stop and wait for approval.
