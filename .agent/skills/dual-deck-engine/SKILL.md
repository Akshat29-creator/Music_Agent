---
name: dual-deck-engine
description: Use for any work on two-player crossfades, cueing, volume ramps, ad/stall handling.
---
- Decks A and B are YT.Player instances. One is LIVE, one is CUE.
- Pre-cue: mute, loadVideoById(id, startSeconds), wait for PLAYING, pause, keep muted. The buffer is now warm.
- Ad guard: if the cue deck reports a duration or videoData that doesn't match the expected track, or never reaches PLAYING with the right id, keep LIVE going and retry for up to 45s. Then skip the track.
- Equal-power ramp: out = cos(t*PI/2), in = sin(t*PI/2). Never linear.
- Transition types: blend (overlap 4-10s), dip (fade through silence, used by Spotify), beat-cut (hard cut at the next bar using stored BPM).
- Start time: LIVE hook end minus overlap. A Web Worker emits the "go" tick; rAF does the ramp.
- On blend end: swap roles, stop the old deck, cue the next-next track.
- Failure modes to test: embed blocked (error 101/150), buffering stall, tab hidden, seek rejected, network drop.
