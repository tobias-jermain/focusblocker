# operation.md — Development workflow

> Day-to-day git and contribution workflow for Focus. Follow these steps for every change, no matter how small.

---

## Repository

- **Remote**: https://github.com/tobias-jermain/focusblocker
- **Default branch**: `main`
- All work is done on feature/fix branches — never commit directly to `main`.

---

## Branch naming

| Type | Pattern | Example |
|------|---------|---------|
| New feature | `feature/<item>` | `feature/session-timer` |
| Bug fix | `fix/<item>` | `fix/hosts-file-write` |
| Chore / tooling | `chore/<item>` | `chore/update-deps` |
| Refactor | `refactor/<item>` | `refactor/db-layer` |
| Docs | `docs/<item>` | `docs/readme-setup` |
| Sub-item scope | `<type>/<item>/<sub-item>` | `feature/rules/subdomain-support` |

Use lowercase, hyphens only — no underscores or slashes beyond the type prefix.

---

## Day-to-day workflow

### 1. Start from a clean main

```sh
git checkout main
git pull origin main
```

### 2. Create a branch

```sh
git checkout -b feature/your-feature
```

### 3. Make changes, commit often

Use [Conventional Commits](https://www.conventionalcommits.org/):

```
feat: add hosts file writer
fix: session timer off-by-one on resume
chore: bump tauri to 2.1
docs: document elevation requirements
refactor: extract db helpers into db.rs
test: add unit tests for hosts parser
```

Keep commits small and focused. One logical change per commit.

### 4. Push and open a PR

```sh
git push -u origin feature/your-feature
```

Then open a PR on GitHub targeting `main`. PR titles follow the same Conventional Commits format.

### 5. PR checklist before requesting review

- [ ] Branch is up to date with `main` (rebase, not merge)
- [ ] No debug logs or commented-out code left in
- [ ] `CLAUDE.md` build status table updated if a feature changed state
- [ ] PR description explains *why*, not just *what*

### 6. Merging

- Squash merge or rebase merge — no merge commits on `main`
- Delete the branch after merge

---

## Rebasing onto main

When `main` has moved ahead of your branch:

```sh
git fetch origin
git rebase origin/main
# resolve any conflicts, then:
git rebase --continue
git push --force-with-lease origin feature/your-feature
```

Use `--force-with-lease`, never plain `--force`.

---

## Hotfixes

For urgent fixes to a released version:

1. Branch off `main`: `fix/critical-hosts-corruption`
2. Make the minimal fix — no unrelated changes
3. PR → merge → tag a patch release if applicable

---

## Tagging releases

```sh
git tag -a v0.1.0 -m "v0.1.0 — initial MVP"
git push origin v0.1.0
```

Follow [semver](https://semver.org/): `MAJOR.MINOR.PATCH`.

- `PATCH` — bug fixes, no new features
- `MINOR` — new backward-compatible features
- `MAJOR` — breaking changes or major milestones

Pushing a tag triggers the release GitHub Action (see below), which builds and packages the installer automatically.

---

## Packaging and releases

Releases are built and distributed via **GitHub Actions** using **Inno Setup** to produce a standard Windows installer (`.exe`).

### How it works

1. A tag push (`v*.*.*`) triggers the release workflow at `.github/workflows/release.yml`.
2. The workflow:
   - Checks out the repo on a `windows-latest` runner (required for Inno Setup and Windows-specific Tauri builds)
   - Installs Rust (stable), Node, and pnpm
   - Runs `pnpm tauri build` to compile the Rust backend and bundle the frontend
   - Runs Inno Setup (`iscc`) against `installer/focus.iss` to produce `FocusSetup-<version>.exe`
   - Uploads the installer as a GitHub Release asset
3. The finished installer is attached to the GitHub Release and available for direct download.

### Inno Setup script

The Inno Setup script lives at `installer/focus.iss`. Key things it handles:

- Copies the compiled Tauri binary and any side files to the install directory
- Creates Start Menu and optional Desktop shortcuts
- Registers an uninstaller
- Requests elevation (`PrivilegesRequired=admin`) — required for hosts file and firewall access

### Signing (future)

Code-signing is not configured for v0.1. Windows will show a SmartScreen warning on first run. A self-signed or purchased certificate can be wired into the workflow later via a repository secret.

### Running the installer build locally

```sh
# Build the Tauri app first
pnpm tauri build

# Then compile the installer (requires Inno Setup installed)
iscc installer\focus.iss
```

The output installer appears in `installer\Output\`.

---

## Local dev setup

```sh
# Prerequisites: Rust (stable), Node 20+, pnpm
pnpm install
pnpm tauri dev       # runs frontend + Rust backend together
```

Run with admin privileges for hosts file and firewall commands to work.

---

## Notes

- Do not push secrets, `.env` files, or local config to the repo.
- `dist/`, `target/`, and `node_modules/` are gitignored — never force-add them.
- If a build breaks on `main`, fixing it takes priority over all other work.
