## Why

The site's main player (`MzMd_Fier.swf`, ActionScript 1, 2008) requires the Flash Player plugin, which no browser supports anymore — the player is currently unusable for visitors. It needs to be rebuilt as a native HTML/JS/CSS component with the same retro visual identity, so the site's core listening experience works again.

## What Changes

- Replace the `_player.php` `<object>`/`<embed>` Flash embed with a native HTML/CSS/JS player component (Prev/Play/Stop/Next, 4 style buttons: random/acid/bass/chip)
- Reproduce the SWF's visual identity pixel-for-pixel: 436×240 black canvas, Courier New rendered small and unantialiased for all text ("PRESS PLAY ON TAPE" idle state, scrolling now-playing title, style/control labels), the bouncing title marquee, the blinking "on air" indicator, and the animated colour-cycling progress/loading bars (palette: `FC5654 54FE54 FCFE54 5456FC FC56FC 54FEFC`)
- **BREAKING**: Replace the `parleAvecFlash` Flash `ExternalInterface` bridge with a DOM `CustomEvent` contract (`mazemod:*` namespace). The player both listens for playlist-load requests and emits its own playback state events (track change, play, stop) — a capability the Flash version never had
- Update the two call sites that currently invoke `document.getElementById('mazemod_player').parleAvecFlash(url)` (`layout.php`, the `.player-playlist` links rendered by `_playlist/full.php`) to dispatch/consume the new events instead
- **BREAKING**: Retire the `xspf` playlist format (`mmPlaylistGenerator`, the bundled `File_XSPF` PEAR library, and the `.xspf` view templates) — nothing except the Flash player ever consumed it
- Add a `json` playlist format following the existing `getPlaylistAs{Format}` driver convention in `tracksActions`, used by the new player to fetch style playlists (`/tracks/random`, `/tracks/:tags`) and specific playlists (`playlist_tracks?sf_format=json`)
- Out of scope: `dewplayer-mini.swf` (backend track-listing preview widget) and any wider framework/stack modernization

## Capabilities

### New Capabilities
- `web-player`: the in-browser HTML/CSS/JS player replacing the Flash movie — playback controls, pixel-perfect retro rendering, and the `mazemod:*` event contract for loading playlists and reporting playback state
- `playlist-feed`: server-side playlist delivery format(s) consumed by the player — adds `json`, removes `xspf`

### Modified Capabilities
(none — no pre-existing specs cover this behavior)

## Impact

- **Removed**: `src/web/swf/MzMd_Fier.{fla,swf,as}`, `src/File/XSPF/**`, `mmPlaylistGenerator.class.php`, `*.xspf.php` templates, the `swfobject.js` include for this player
- **Added**: new player JS/CSS module (structure TBD in design.md), `*.json.php` playlist templates, `getPlaylistAsJson()` on `tracksActions`
- **Modified**: `src/apps/frontend/templates/_player.php`, `src/apps/frontend/templates/layout.php`, `src/apps/frontend/modules/pages/templates/_playlist/full.php`, `src/apps/frontend/modules/tracks/config/view.yml`, `src/apps/frontend/modules/tracks/actions/actions.class.php`
- **Unaffected**: `zip`/`txt` playlist formats (Download/Readme links), `dewplayer-mini.swf`, the Symfony/Propel stack itself
