## Context

The original `meinMzMd_Fier.as` (ActionScript 1, single-frame movie at 24fps, all animation driven by `onEnterFrame`) gives concrete, reverse-engineered timing constants worth preserving as the starting point for the HTML rebuild:

- Blink toggle ("on air", rollover highlight): every 9 frames ≈ 375ms per state (~750ms full cycle)
- Progress bar color cycle: every frame ≈ 42ms per palette step (6-color loop ≈ 250ms)
- Loading bar color cycle: every 6 frames ≈ 250ms per palette step (6-color loop ≈ 1.5s)
- Title marquee: 3px/frame at 24fps ≈ 72px/s

Only one font is embedded in the SWF (`DefineFont3` tagged `"Courier New_12pt_st"`) — the pixel-block look of all text comes from Courier New rendered small without anti-aliasing (Flash 8 "bitmap text"), not a custom pixel font.

Tracks are served as MP3 (`Track::getConvertedFilename()`), so no plugin or Web Audio decoding work is needed to play them.

See proposal.md for the motivation and scope; see specs/web-player and specs/playlist-feed for the behavior contract.

## Goals / Non-Goals

**Goals:**
- Match the original's timing and color-cycling behavior closely enough that the retro feel reads as the same player
- Keep the implementation dependency-free, consistent with staying on the existing stack (proposal decision)

**Non-Goals:**
- Bit-for-bit rasterized identity with the Flash 8 renderer (different OS/browser font rasterizers will never match exactly)
- Any player capability beyond what's in specs/web-player (e.g. no queueing UI, no volume control — the original had none)

## Decisions

**DOM + CSS + requestAnimationFrame, not Canvas.** The visuals are flat-colored rectangles, text, and position changes — all things DOM/CSS already does. A `requestAnimationFrame` loop mutates a handful of inline styles (bar widths, bar/indicator colors, title `transform: translateX`) directly, mirroring the original's `onEnterFrame`. Canvas was considered for a more literal pixel-buffer reproduction but adds redraw/hit-testing complexity for no behavioral gain here, and makes the controls harder to keep accessible (real `<button>` elements vs hand-rolled hit regions).

**Native `<audio>` element, not raw Web Audio API.** `<audio>` already exposes everything the original `Sound` object used: `buffered` (≈ `getBytesLoaded`/`getBytesTotal`), `currentTime`/`duration` (≈ `getPosition`/`getDuration`), and an `ended` event (≈ `onSoundComplete`). Web Audio would mean owning manual buffering/decoding for a capability `<audio>` already provides.

**Text via CSS, not a rasterized pixel font.** `font-family: 'Courier New', Courier, monospace` at a small fixed size, with anti-aliasing disabled as far as each browser allows (`-webkit-font-smoothing: none`, `text-rendering: optimizeSpeed`, `image-rendering` hints where relevant). Rasterizing every string to a bitmap/spritesheet font would get closer to pixel-identical but is only worth doing if visual QA finds the CSS approach isn't reading as "pixel" enough.

**One small vanilla-JS module, no framework.** A single player object owns the track list, current index, the `<audio>` element, and DOM refs; it exposes no public API beyond the `mazemod:*` events (spec: web-player → External playlist loading contract / Playback state events). No framework dependency is introduced, consistent with the proposal's "stay on the existing stack."

**Playlist JSON shape: a flat track array.** `[{ "url": "...", "title": "...", "artist": "..." }, ...]` — no playlist-level wrapper object. The original player only ever displayed per-track title/artist during playback, never playlist-level title/author, so there's nothing else to carry. `getPlaylistAsJson()` on `tracksActions` builds this directly from the track collection; no generator class is introduced for backend JSON output (`mmPlaylistGenerator` existed to wrap the `File_XSPF` library's API, which JSON has no equivalent need for).

**Events dispatched on `window`.** Matches the existing singleton assumption (one `#player` region, one player instance) and needs no DOM element reference at either call site, unlike the old `document.getElementById('mazemod_player')` pattern.

## Risks / Trade-offs

- [Browser font rasterizers won't reproduce Flash 8's bitmap-text rendering exactly] → Mitigation: treat the CSS font size/smoothing as a starting point to be visually tuned against the reference screenshots (`mm_player.png`, `mm_player_loadbar.gif`) during implementation, not a value to get "correct" analytically.
- [Retiring XSPF removes a real, if unused-in-this-codebase, capability — importing the playlist into an external player] → Mitigation: already an accepted trade-off in the proposal; no consumer of the `xspf` format exists anywhere else in the codebase.
- [Browser autoplay policies block unprompted audio playback, unlike the SWF which could start playing as soon as a style loaded] → Mitigation: no behavior change needed — playback in both the old and new player only ever starts from a control the visitor just clicked (style button or Play), which satisfies browsers' user-gesture requirement.

## Migration Plan

1. Add the `json` playlist format (`getPlaylistAsJson()`, `*.json.php` templates, `view.yml` entries) alongside the existing `xspf`/`zip`/`txt` formats — additive, no existing behavior touched yet.
2. Build and ship the new player component, wired to `json`, replacing the `_player.php` embed and updating the two `parleAvecFlash` call sites to the `mazemod:*` event contract.
3. Once the new player is live and verified, remove `xspf`: `mmPlaylistGenerator`, the bundled `File_XSPF` library, the `.xspf` templates and their `view.yml` entries.
4. Delete the retired Flash sources (`MzMd_Fier.{fla,swf,as}`) and the now-unused `swfobject.js` include.

Rollback at any step is a plain revert — no database migration is involved.

## Open Questions

- Exact CSS font-size/line-height for Courier New to visually match the original's 240px-tall layout can't be derived from the decompiled SWF (Flash's internal em-square scaling isn't recoverable) — it needs to be picked by eye against the reference screenshots during implementation. Doesn't change the spec or task breakdown, only a tuning value.
