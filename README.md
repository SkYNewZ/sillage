# Sillage

A local, French-language project dashboard for macOS. Find an old repository by its folder name, see which builds failed and open the relevant pull request or workflow run. Sillage groups clones, Git worktrees and explicitly linked mirrors while keeping forks separate.

![Sillage with fictional repositories](docs/overview.png)

## Run on your Mac

Use macOS with OrbStack running, Node.js 26, Git, Make and [fd](https://github.com/sharkdp/fd). No npm install is required. Sign in with `gh auth login` for GitHub and `glab auth login` for GitLab.com. Unavailable sources are shown separately.

1. Clone this repository and open its directory.
2. Review the scan scope below. Set exclusions **before the first start**.
3. Run `make verify` for offline tests, then `make start`.
4. Open [sillage.orb.local](https://sillage.orb.local) or [127.0.0.1:4783](http://127.0.0.1:4783). Browser preferences are separate for each address.

`make start` builds the web image and installs a user LaunchAgent named `dev.sillage.collector`. OrbStack restarts the container unless explicitly stopped. Run `make start` again after updating the code or profile. `make stop` stops both services and disables automatic startup. It keeps your data.

## Scan scope and privacy

The collector reads repositories under `~/src`, existing linked worktrees even outside this directory, and repositories available through your signed-in forge accounts. Folder exclusions apply to local discovery. They do not hide repositories returned by a forge. To add a GitHub-compatible forge, authenticate with `gh` and set `forge` to its hostname.

Optional `profile.json` in the repository root, ignored by Git:

```json
{
  "exclude": ["work"],
  "excludeHosts": ["git.example.org"],
  "display": {"demo": "Demo"},
  "descriptions": {"demo": "Sample project"}
}
```

The installed profile persists when the source file is absent. Use `{}` to clear its overrides. Collector state lives in `~/Library/Application Support/Sillage`. The web container reads a snapshot containing private metadata, local paths and icons. It can write refresh signals in a separate directory. Keep OrbStack LAN sharing disabled. Anyone able to reach the local service can read the dashboard.

## Daily use

- Press ⌘K or / to search, then use the arrow keys, Enter and Escape.
- Review folders without Git under **À confirmer**. Open a project to copy its working paths.
- Sillage checks for changes every five minutes while in use. Inactive projects and very large PR lists have a longer refresh interval. **Actualiser** requests a full refresh.
- Disk usage includes build products and dependencies. Shared APFS blocks can affect the estimate.

## License

[MIT](LICENSE). Figtree is distributed under the [SIL Open Font License](public/OFL.txt).
