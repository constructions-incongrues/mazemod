## Context

`src/web/.htaccess` relies on `mod_rewrite` (Apache-specific syntax), so the container needs to be Apache + mod_php, not nginx+php-fpm, to avoid translating those rules.

Schema changes go through `sfPropelMigrationsLightPlugin` (`php symfony propel:migrate`), consuming the numbered files in `src/data/migrations/`. Propel's generated model classes (`src/lib/model/*.php`, e.g. `Track extends BaseTrack`) are already committed — there is no `propel:build` step to run locally, only `propel:migrate` against a fresh database, then `propel:data-load` against `src/data/fixtures/*.yml`.

See proposal.md - Why for the Vagrant drift this replaces.

## Goals / Non-Goals

**Goals:**
- `docker compose up` gets a working site with seeded data, no manual steps beyond that
- No dependency on `ananas-build-toolkit` (private repo) or a JVM/ant toolchain for local dev
- Fix the two concrete Vagrant bugs found (DB name mismatch, dead fixture-loading path) by construction, not by patching provision.sh

**Non-Goals:**
- Matching production (`etc/pastishosting/`) exactly — this is dev-only tooling
- CI integration
- Replacing or modifying `ananas-build-toolkit` itself

## Decisions

**PHP 5.6-apache base image.** Matches the proposal's rationale (last version with the legacy `ext/mysql` driver available, in case Creole's `mysql://` DSN needs it) and Apache gives `.htaccess`/mod_rewrite compatibility for free.

**MariaDB, not MySQL.** MySQL 8's default `caching_sha2_password` auth plugin isn't spoken by old PHP mysql/mysqli clients; MariaDB avoids that class of problem entirely without extra configuration. Its wire protocol is MySQL-compatible at the level this old Creole driver cares about.

**`etc/docker/databases.yml` is bind-mounted over `src/config/databases.yml`, not copied by the entrypoint.** An entrypoint `cp` would overwrite the committed file on the host too, since `src/` is bind-mounted into the container for live editing during dev. A `docker-compose.yml` volume mapping that one file read-only avoids ever touching the host's default `databases.yml` (which stays pointed at `localhost`, correct for a bare-metal/non-Docker setup).

**A plain shell entrypoint, not a port of `ant configure build`.** The toolkit's build step, as far as this repo shows, does three things for local dev: install PHP deps, create/chmod `src/cache` and `src/log`, and get the schema+data into the DB. All three are a few lines of shell (`composer install`, `mkdir -p ... && chmod 777 ...`, `propel:migrate` + `propel:data-load`) — running the actual toolkit would mean vendoring a private git dependency and a JVM/ant install in the image for no behavioral gain here.

**Commit `frontend_dev.php`/`backend_dev.php` to the repo, rather than generating them at container start.** They're static, three-line files (same pattern as `index.php`, with `'dev', true` instead of `'prod', false`). Committing them means they also work for anyone running this outside Docker, and there's nothing container-specific about their content.

## Risks / Trade-offs

- [PHP 5.6 is EOL — no security patches, and the official Docker Hub image could eventually be pulled] → Mitigation: acceptable since this is explicitly local-dev-only, never internet-facing; pin the exact image digest so a future Hub change can't silently break the build.
- [Unverified whether Creole's `mysql://` DSN resolves to the legacy `ext/mysql` driver, `mysqli`, or `pdo_mysql` at runtime — can't be confirmed without booting the app] → Mitigation: install `pdo_mysql` and `mysqli` in the image regardless; if the app errors on first boot needing legacy `ext/mysql` specifically, that's one more `docker-php-ext-install` line, not a redesign.
- [Bind-mounting `src/` means container-written files (`src/cache`, `src/log`) can end up owned by the container's user, causing host-side permission friction] → Mitigation: `chmod 777` on those directories, same as `provision.sh` already did — a known wart, not a regression.

## Migration Plan

1. Add `etc/docker/databases.yml` (DSN pointing at the `db` service).
2. Add `docker-compose.yml`: `app` (PHP 5.6 + Apache) and `db` (MariaDB) services, with `src/` bind-mounted, `etc/docker/databases.yml` bind-mounted over `src/config/databases.yml`, and a named volume for MariaDB's data directory.
3. Add the image build (Dockerfile or inline `build:` config) and entrypoint script: `composer install`, `mkdir -p src/cache src/log && chmod 777` them, `propel:migrate`, `propel:data-load`, `cache:clear`.
4. Commit `src/web/frontend_dev.php` and `src/web/backend_dev.php`.
5. Remove `Vagrantfile` and `provision.sh`.

Rollback is a plain revert — no data outside the disposable `db` container volume is at stake, and the removed Vagrant files come back from git history if ever needed.

## Open Questions

- Whether Creole needs the legacy `ext/mysql` driver specifically, or runs fine over `mysqli`/`pdo_mysql`, can only be confirmed by booting the container — doesn't change the task breakdown, only possibly which PHP extensions get installed.
