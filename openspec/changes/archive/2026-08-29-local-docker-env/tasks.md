## 1. Config and dev front controllers

- [x] 1.1 Add `etc/docker/databases.yml`, DSN pointing at the `db` service (host `db`, matching the credentials/db name used in the `db` service definition from 2.2)
- [x] 1.2 Commit `src/web/frontend_dev.php` (same pattern as `index.php`, using `'dev', true`)
- [x] 1.3 Commit `src/web/backend_dev.php` (same pattern as `backend.php`, using `'dev', true`)

## 2. Docker services

- [x] 2.1 Write the `app` image build: `php:5.6-apache` base, `docker-php-ext-install pdo_mysql mysqli zip`, enable `mod_rewrite` — also had to add legacy `ext/mysql` (Creole's `mysql://` DSN needs it specifically, confirmed by booting the container — this was design.md's noted open question, now resolved), point apt at `archive.debian.org` with unauthenticated packages allowed (Debian Stretch's normal mirrors are gone, EOL), and set `date.timezone`/`display_errors` in php.ini
- [x] 2.2 Write `docker-compose.yml`: `app` service (the 2.1 build, `src/` bind-mounted, `etc/docker/databases.yml` bind-mounted read-only over `src/config/databases.yml`, port exposed) and `db` service (`mariadb` image, root/db credentials matching 1.1, named volume for the data directory) — also added a healthcheck + `depends_on: condition: service_healthy`, since the app otherwise starts migrating before MariaDB accepts connections
- [x] 2.3 Write the entrypoint script: `mkdir -p src/cache src/log && chmod 777` them, `php src/symfony propel:migrate frontend --env=dev`, `php src/symfony propel:data-load frontend --env=dev`, `php src/symfony cache:clear`, then start Apache in the foreground — dropped the planned `composer install` step: `composer.json`'s only dependency is `ananas-build-toolkit` itself (private repo, plus a `post-install-cmd` that re-invokes `ant`/the toolkit we're bypassing), and nothing in the app's runtime bootstrap ever requires a composer-managed `vendor/` — running it would only fail for no benefit

## 3. Retire Vagrant

- [x] 3.1 Remove `Vagrantfile`
- [x] 3.2 Remove `provision.sh`

## 4. Verification

- [x] 4.1 `docker compose up` boots cleanly and the frontend is reachable via `frontend_dev.php` with seeded fixture data visible (tracks/playlists/tags from `src/data/fixtures/`) — verified in a real browser
- [x] 4.2 The backend is reachable via `backend_dev.php`
- [x] 4.3 Using this environment, complete the 4 QA tasks left open in `rewrite-flash-player-html` (1.5, 7.1, 7.2, 7.3) — done, see that change's tasks.md. One boundary found along the way: `src/web/chip/mp3/` doesn't exist anywhere in this repo, so actual audio playback can't be exercised locally (pre-existing, out of scope — the converted MP3s are never checked in). Everything else (JSON feeds, player UI, controls, style loading, the `mazemod:load-playlist` event contract, on-air blink) was verified working in a real browser
- [x] 4.4 Run `openspec validate --changes local-docker-env --strict`

## 5. Fixes made along the way (not in the original task list)

Two additional issues surfaced only by actually booting the environment, each discussed with the user before fixing:

- [x] 5.1 `src/data/migrations/001_init.sql` and `002_links_manager.sql` used the `)Type=InnoDB;` syntax, deprecated since MySQL 4.1 and removed in modern MariaDB/MySQL — every `CREATE TABLE` in the initial schema failed. Changed to `)ENGINE=InnoDB;` (the living equivalent, zero behavior change) in both files.
- [x] 5.2 Under PHP 5.6 + `dev` environment's `error_reporting: E_ALL | E_STRICT`, this old symfony core repeatedly hits deprecated-PHP-syntax warnings (`ob_start('')` with an empty callback, `preg_replace()`'s `/e` modifier) that symfony's own dev-mode debug handler renders inline as HTML — corrupting every JSON response the player fetches. Fixed at the source in `src/apps/frontend/config/settings.yml` and `src/apps/backend/config/settings.yml`'s `dev:` block: added `compressed: on` (avoids the empty-string `ob_start` call) and narrowed `error_reporting` to `E_ALL & ~E_DEPRECATED & ~E_STRICT & ~E_NOTICE` (keeps real warnings/errors visible, drops legacy-code noise).
