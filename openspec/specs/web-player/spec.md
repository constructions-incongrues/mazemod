# web-player Specification

## Purpose

The in-browser player that lets visitors browse Mazemod's chiptune styles and playlists and listen to tracks, replacing the retired Flash movie with a visually equivalent HTML/CSS/JS component.

## Requirements

### Requirement: Retro visual reproduction
The player SHALL render as a 436×240 black-background component visually equivalent to the original Flash movie, using Courier New rendered at a small, non-antialiased size for all text, and the palette `FC5654, 54FE54, FCFE54, 5456FC, FC56FC, 54FEFC` for animated bar coloring.

#### Scenario: Idle state before any playlist has loaded
- **WHEN** the player is rendered with no playlist yet loaded
- **THEN** it displays "PRESS PLAY ON TAPE" as its title text

### Requirement: Playback controls
The player SHALL provide Prev, Play, Stop, and Next controls that operate on the currently loaded playlist.

#### Scenario: Next advances and plays the following track
- **WHEN** the visitor activates Next
- **THEN** the player advances to the next track in the current playlist and starts playback, wrapping to the first track after the last

#### Scenario: Prev returns to the previous track
- **WHEN** the visitor activates Prev
- **THEN** the player moves to the previous track and starts playback, wrapping to the last track before the first

#### Scenario: Stop halts playback and remembers position
- **WHEN** the visitor activates Stop
- **THEN** playback halts and the player remembers the current position so a subsequent Play resumes from it

### Requirement: Style selection
The player SHALL offer four style buttons (random, acid, bass, chip) that each load the corresponding style's playlist and begin playback.

#### Scenario: Selecting a style loads its playlist
- **WHEN** the visitor selects the "acid" style
- **THEN** the player fetches the "acid" style's playlist and starts playing a track from it

#### Scenario: Random style shuffles track order
- **WHEN** the "random" style's playlist is loaded
- **THEN** the player plays its tracks in shuffled order

### Requirement: Now-playing title marquee
While a track is playing, the player SHALL display its title and artist, scrolling the text when it is wider than the display area and centering it when it fits.

#### Scenario: Track title changes
- **WHEN** a new track starts playing
- **THEN** the player updates the displayed title/artist to the new track's

### Requirement: Progress indication
The player SHALL show separate loading and playback progress indicators for the current track, each animated with a cycling color from the palette, plus a blinking "on air" indicator while a track is playing.

#### Scenario: Track finishes buffering
- **WHEN** a track has finished downloading
- **THEN** the loading indicator reflects full progress and the playback progress indicator begins tracking playback position

### Requirement: External playlist loading contract
The player SHALL listen for a `mazemod:load-playlist` DOM CustomEvent, with the playlist URL in its `detail`, and on receiving it load and start playing that playlist, replacing whatever is currently loaded.

#### Scenario: Page dispatches a playlist-load event
- **WHEN** `mazemod:load-playlist` is dispatched with `detail.url` pointing to a playlist
- **THEN** the player fetches that playlist and starts playing it

### Requirement: Playback state events
The player SHALL emit `mazemod:*` DOM CustomEvents reporting its playback state changes (track change, play, stop) so other parts of the page can react.

#### Scenario: Track changes
- **WHEN** the player starts playing a new track
- **THEN** it dispatches a `mazemod:trackchange` event with the new track's information in its `detail`

#### Scenario: Playback stops
- **WHEN** the visitor activates Stop
- **THEN** the player dispatches a `mazemod:stop` event
