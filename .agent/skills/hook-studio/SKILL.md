---
name: hook-studio
description: Use for hook (best-part) data, confidence scoring, and the correction UI.
---
Hook record: {start, end, source, confidence, version}. Source priority:
1. manual (user-edited, always wins)
2. curated (from the seed CSV)
3. telemetry (derived from this app's own play data)
4. llm_guess (low confidence, always flagged unverified)
5. fallback (start at 20% of duration, length 45s)
Telemetry: log {trackId, skippedAtSec, replayed, fireTapped}. Weekly job: cluster skip/replay positions, nudge hook start earlier/later by median, raise confidence when 20+ sessions agree.
Studio UI: a timeline with draggable IN/OUT handles, a "preview this window" button, and an A/B toggle between the old and new cuts.
