# Sillage (scratch copy)

Sillage is a local, French-language dashboard of the user's repositories, pull requests and CI, for macOS with OrbStack. Plain Node 26 ES modules and browser JavaScript: no npm dependencies, no bundler.

## Commands

Run them from the root or from `publication/`; each copy has its own `Makefile`.

```sh
make verify                                                  # syntax check, then all tests, offline
node --test local.test.mjs                                   # one file
node --test --test-name-pattern='mirror' identity.test.mjs   # one test
```

- Tests need Git and `fd`.
- `make start` builds the image, installs the collector and replaces the running service, whichever copy it runs from. `make stop` disables both services. Run them only when the user asks.

## Architecture

Two processes share only files under `~/Library/Application Support/Sillage`:

- **Collector** (`collector.mjs`), a macOS LaunchAgent (`dev.sillage.collector`). It alone has access to Git, the filesystem and the `gh`/`glab` sessions.
- **Web** (`server.mjs`), a read-only container on `127.0.0.1:4783`. It mounts `published/` read-only and `requests/` read-write.

A refresh goes through these steps:

1. `GET /data` creates `requests/visit`; `POST /refresh` creates `requests/refresh`. The collector polls for both every second. A visit triggers a run at most every five minutes; a refresh forces a full one.
2. `local.mjs` scans `~/src` and measures disk use. `remote.mjs` lists and inspects the repositories of each host. `sync.mjs` decides which repositories to inspect again and keeps the last known PR and CI data, marked stale, when a call fails. Results go to `.cache/`.
3. `catalog.mjs` turns the caches into projects, using `identity.mjs` to group them. `assets.mjs` then adds icons and languages for GitHub repositories.
4. The collector writes `published/catalog.json` and `published/status.json`. The server reports `offline` when the heartbeat is older than 35 seconds.

`public/app.js` renders the whole interface from `/data`. Choices about folders without Git stay in `localStorage`, so they are separate for each address.

## Rules that span files

- **Grouping** (`identity.mjs`): clones, worktrees and declared mirrors merge. Forks, namesakes and different ids on one host stay separate, unless an explicit mirror links them. Never group by name.
- **New collector module**: add it to the `install` loop in `manage.sh`, or the installed collector cannot import it.
- **New web asset**: add it to `files` in `server.mjs` and to the `.dockerignore` allowlist. The CSP allows only same-origin scripts and styles, with no inline code.
- **Paths are relative to the working directory** (`.cache/`, `published/`, `requests/`, `profile.json`), and importing `sync.mjs` creates `.cache/`. Tests that touch them run in a temporary directory.
- **Atomic writes**: write JSON to a `.tmp` file, then rename it, because the other process may be reading.
- **Untrusted input**: repository metadata goes through `httpsUrl`, `safeText` and `iconUri` in `local.mjs`, `link` in `remote.mjs`, and `esc` in `app.js` before it reaches the page.

## Private data

`profile.json` (optional, format in the README) sets exclusions, display names and an extra GitHub-compatible forge. Never copy it, cache files, real repository metadata or screenshots of live data into `publication/`. Tests use synthetic data.
