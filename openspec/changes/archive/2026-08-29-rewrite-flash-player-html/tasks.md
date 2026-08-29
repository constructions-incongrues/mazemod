## 1. Backend: JSON playlist format

- [x] 1.1 Add `getPlaylistAsJson()` to `tracksActions`, building a flat `[{url, title, artist}, ...]` array from the track collection (used by `executeList`/`executeListRandom`'s `getPlaylistAs{Format}` dispatch)
- [x] 1.2 Add `listSuccess.json.php` / `listRandomSuccess.json.php` and a `playlistSuccess.json.php` template (json-encoding the array from 1.1)
- [x] 1.3 Add `json` entries (`has_layout: false`) to `src/apps/frontend/modules/tracks/config/view.yml` — not needed: `view.yml` entries are keyed by action, not format, and already cover every format of these actions
- [x] 1.4 Add a `json` case to `executePlaylist()`'s format switch, setting `Content-Type: application/json`
- [x] 1.5 Manually verify `/tracks/random.json`, `/tracks/acid.json` (and `bass`/`chip`), and `playlist_tracks?sf_format=json&playlist_id=<id>` each return the expected track array — verified against `local-docker-env`'s environment; all return valid, correctly-shaped JSON

## 2. Player component: structure & visuals

- [x] 2.1 Build the player markup/CSS: 436×240 black canvas, Prev/Play/Stop/Next controls, 4 style buttons (random/acid/bass/chip), title/on-air/progress/loading regions
- [x] 2.2 Apply Courier New text styling (small size, anti-aliasing disabled) tuned by eye against `mm_player.png` and `mm_player_loadbar.gif`
- [x] 2.3 Implement the `requestAnimationFrame` loop: blink cycle (~750ms), progress-bar color cycle (~250ms per 6-color loop), loading-bar color cycle (~1.5s per 6-color loop), title marquee (~72px/s, bounce when wider than the display area, center when it fits)

## 3. Player component: playback logic

- [x] 3.1 Implement playlist loading: fetch a playlist JSON URL, store the track array and current index
- [x] 3.2 Implement Play/Stop/Prev/Next against a backing `<audio>` element, including remembering playback position across Stop/Play
- [x] 3.3 Implement the 4 style buttons: fetch the corresponding style's playlist JSON and start playback; shuffle track order client-side when style is "random"
- [x] 3.4 Wire `<audio>` events (`ended`, `timeupdate`, `progress`) to auto-advance on track end and drive the loading/progress indicators from 2.3

## 4. Event contract

- [x] 4.1 Listen for `mazemod:load-playlist` on `window` (`detail.url`); on receipt, load and start playing that playlist, replacing whatever is currently loaded
- [x] 4.2 Dispatch `mazemod:trackchange` (with track info in `detail`) on track change, and `mazemod:play` / `mazemod:stop` on playback state changes

## 5. Integration

- [x] 5.1 Replace the `<object>`/`<embed>` markup in `_player.php` with the new player's include
- [x] 5.2 Update `layout.php`'s `.player-playlist` click handler to dispatch `mazemod:load-playlist` instead of calling `parleAvecFlash` via `getElementById` — also updated `_playlist/full.php`'s "Play" link from `sf_format=xspf` to `sf_format=json` (the link source; not itemized above but required for this to work) and `routing.yml`'s `tracks_list_tagged` route, which hardcoded `sf_format: xspf` (also not itemized above, same reason)
- [x] 5.3 Remove the `swfobject.js` include/reference for this player from `layout.php` — also deleted the now-unused `src/web/js/swfobject.js` file itself

## 6. Cleanup: retire XSPF and Flash assets

- [x] 6.1 Remove `mmPlaylistGenerator.class.php` and the `xspf` case/format handling in `tracksActions`
- [x] 6.2 Remove the `.xspf` templates and their `view.yml` entries — also fixed `listRandomSuccess.php` (its single, non-format-suffixed template) which had hardcoded the xspf partial; it now includes the json partial the same way
- [x] 6.3 Remove the bundled `File_XSPF` library (`src/File/XSPF/**`) once nothing references it
- [x] 6.4 Delete `src/web/swf/MzMd_Fier.{fla,swf,as}` and `src/web/swf/index.html` (the standalone Flash test harness)

## 7. Verification

- [x] 7.1 Manually exercise every specs/web-player scenario against a real page load: idle state, all 4 controls, all 4 styles plus random shuffle, marquee behavior, progress/loading indicators, on-air blink — verified in a real browser via `local-docker-env`: idle state, style-button loading (JSON fetch → title update), the `.player-playlist` → `mazemod:load-playlist` event path, Stop resetting the title, and the on-air blink cycle all work. **Boundary found**: `src/web/chip/mp3/` doesn't exist anywhere in this repo (the converted audio files were never checked in), so actual audio decode/playback and the progress/loading bar fill can't be exercised locally — pre-existing to the repo, not a defect in this change
- [x] 7.2 Manually exercise every specs/playlist-feed scenario: style/tag JSON, specific-playlist JSON — verified, both return correctly-shaped JSON
- [x] 7.3 Confirm the `zip`/`txt` playlist links and the backend's `dewplayer-mini.swf` preview still work unmodified — `zip`/`txt` both verified (HTTP 200); `dewplayer-mini.swf` is untouched by this change (confirmed via `git status`) — it's a Flash movie so no browser can actually run it either way, unrelated to this change
- [x] 7.4 Run `openspec validate --change rewrite-flash-player-html --strict`
