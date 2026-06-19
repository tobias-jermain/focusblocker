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
