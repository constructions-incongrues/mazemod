# playlist-feed Specification

## Purpose

Server-side delivery of track and playlist data in machine-readable formats that the web player and other tools can fetch.

## Requirements

### Requirement: JSON playlist format
The system SHALL serve track listings and playlists as JSON when requested via the `json` format, with each track described by its location URL, title, and creator/artist.

#### Scenario: Fetching a style playlist as JSON
- **WHEN** a client requests a style or tag track listing with `sf_format=json` (e.g. `/tracks/acid.json`)
- **THEN** the response is a JSON document listing the matching tracks, each with its url, title, and artist

#### Scenario: Fetching a specific playlist as JSON
- **WHEN** a client requests `playlist_tracks?sf_format=json&playlist_id=<id>`
- **THEN** the response is a JSON document listing that playlist's tracks, each with its url, title, and artist
