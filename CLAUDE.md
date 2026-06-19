# CLAUDE.md — Focus

> This file is the authoritative context document for AI assistants working on this codebase.
> Read it fully before writing any code, suggesting architecture changes, or modifying files.

---

## What this project is

**Focus** is a lightweight, open-source Windows desktop app for blocking distracting websites and applications. It is built with Tauri 2 (Rust backend) and React 18 (TypeScript frontend). It works entirely locally — no cloud, no telemetry, no network-level interference. Blocking happens via the Windows hosts file (websites) and Windows Firewall rules via `netsh` (apps).

The target user is a power user who wants precise, self-managed distraction control with a clean UI. There are no presets, no hand-holding, and no analytics beyond simple local stats.

---

## Stack at a glance

| Layer | Technology |
|-------|-----------|
| Desktop framework | Tauri 2.x |
| Backend language | Rust (stable) |
| Frontend framework | React 18 + TypeScript |
| Styling | Tailwind CSS v4 |
| UI primitives | Radix UI |
| Icons | Lucide React |
| State management | Zustand |
| Router | TanStack Router |
| Database | SQLite via `tauri-plugin-sql` |
| Local HTTP server | Axum (on `127.0.0.1:7878`) |

---

## Repo structure

```
focus/
├── src-tauri/          # Rust/Tauri backend
│   └── src/
│       ├── main.rs
│       ├── hosts.rs    # Hosts file management
│       ├── firewall.rs # Windows Firewall via netsh
│       ├── scheduler.rs
│       ├── db.rs
│       ├── server.rs   # Local blocking page server
│       └── commands/   # Tauri IPC command handlers
├── src/                # React frontend
│   ├── routes/         # One file per screen
│   ├── components/     # Shared UI components
│   ├── store/          # Zustand stores
│   └── lib/tauri.ts    # Typed command wrappers
├── blocking-page/      # Static HTML served on block
├── project-blueprint.md
└── CLAUDE.md
```

---

## Core concepts

### Rules
A **rule** is a named blocking configuration. It targets either:
- A **website** — a domain + optional subdomain list (e.g. block `shorts.youtube.com`, allow `music.youtube.com`)
- An **app** — a path to a `.exe` (e.g. `C:\...\Discord.exe`)

Rules can be toggled on/off and attached to sessions or schedules.

### Sessions
A **session** is a timed focus block. It activates a set of rules for a duration. Once started:
- Rules cannot be disabled immediately — there is a mandatory **5-minute delay**
- The UI shows a countdown timer
- On completion: an alert fires, rules deactivate

### Schedules
Rules can be set to activate automatically based on day + time range, independently of sessions.

### Blocking mechanisms
| Target | Mechanism |
|--------|-----------|
| Website | Write `127.0.0.1 domain.com` to hosts file, Axum server intercepts and serves blocking page |
| App | Add outbound firewall rule via `netsh advfirewall firewall add rule` |

Both require the app (or its background service) to run elevated.

---

## Coding conventions

### General
- Prefer explicit over clever — this codebase should be readable by someone unfamiliar with it
- Every Tauri command must have a typed wrapper in `src/lib/tauri.ts`
- Never call `invoke()` directly from a component — always go through the typed wrappers
- All user-facing strings are in plain English, sentence case

### Rust
- Use `snake_case` for all identifiers
- Propagate errors with `Result<T, String>` at the Tauri command boundary (convert `anyhow::Error` at the last step)
- Hosts file writes must be atomic: write to a temp file, then rename
- Tag all Focus-managed hosts file entries with a comment block:
  ```
  # Focus [start]
  127.0.0.1 shorts.youtube.com
  # Focus [end]
  ```
- Never modify lines outside the Focus block

### React / TypeScript
- Use `PascalCase` for components, `camelCase` for hooks and utilities
- Hooks must be prefixed with `use` — e.g. `useSession`, `useRules`
- No inline styles — use Tailwind classes only
- No `any` types — if a type is unknown, define it explicitly
- Forms use controlled inputs — no `ref`-based form access

### Database
- All DB access goes through `db.rs` — no raw SQL anywhere else
- Column names are `snake_case`
- IDs are `TEXT` UUIDs generated in Rust with `uuid::Uuid::new_v4()`
- Timestamps are ISO 8601 strings in UTC

### Git
- **Remote**: https://github.com/tobias-jermain/focusblocker
- **Never commit directly to `main`** — all work goes on a branch
- Branch naming: `feature/<item>`, `fix/<item>`, `chore/<item>`, `refactor/<item>`, `docs/<item>`
  - Sub-item scope: `feature/<item>/<sub-item>` (e.g. `feature/rules/subdomain-support`)
- Commit format: Conventional Commits — `feat: add hosts writer`, `fix: session timer off by one`
- PRs are small and focused — one concern per PR
- No merge commits — rebase only (`git rebase origin/main`, use `--force-with-lease` on push)
- See [`operation.md`](./operation.md) for the full day-to-day workflow

---

## Elevation / permissions

The app requires admin privileges to:
1. Write to the Windows hosts file
2. Add/remove Windows Firewall rules

**Implementation approach**: the Tauri app requests elevation on launch. If not elevated, a clear error is shown asking the user to restart as admin. A future improvement is a split-process model (privileged service + unprivileged UI communicating via named pipe) — this is documented in `project-blueprint.md` under Open Questions.

Do not implement the named pipe service architecture without explicit instruction — stick to the elevated main process for now.

---

## What to avoid

- **No cloud calls** — everything is offline. No analytics, no update pings, no telemetry of any kind.
- **No network-level blocking** — do not touch DNS settings, router config, or anything outside the local machine.
- **No preset block lists** — the user builds their own rules. Do not hardcode lists of domains.
- **No whitelist mode** — Focus only has block lists, not allow lists. Do not add whitelist logic.
- **No break timer** — out of scope. Do not add Pomodoro-style break enforcement.
- **No Electron** — this is a Tauri project. Do not suggest migrating.
- **No Redux** — state management is Zustand only.

---

## Current build status

| Feature | Status |
|---------|--------|
| Project scaffold | Done |
| Hosts file writer | Done |
| Rules CRUD | Done |
| Session timer | Done |
| 5-min disable delay | Done |
| Firewall rule writer | Not started (v0.2) |
| Scheduler | Not started (v0.2) |
| Stats dashboard | Partial — logging + queries + cards wired; block events not yet captured (needs port-80 interception) |
| Config export/import | Not started (v0.2) |
| Custom blocking page | Done (default page; in-app editor is v0.2) |
| Dark/light mode | Done |

Update this table as features are completed.

---

## v0.1 MVP scope (do not over-build)

Only these features are in scope for the first shipped version:

1. Tauri app scaffold (React + Tailwind + Zustand)
2. Dashboard screen with static stats placeholders
3. Rules screen — add/edit/delete website rules
4. Hosts file read/write (Rust, elevated)
5. Session start/stop with countdown timer
6. 5-minute delay on mid-session disable
7. SQLite: `rules` and `sessions` tables
8. Local Axum server serving default blocking page
9. Dark + light mode (system preference detection)
10. Normal taskbar window (no system tray for v0.1)

Everything else goes in v0.2. Do not implement v0.2 features in v0.1.

### Packaging

Releases are packaged as a Windows installer via **Inno Setup**, built automatically by a **GitHub Actions** workflow triggered on tag push. The workflow runs on `windows-latest`, compiles the Tauri app, runs `iscc` against `installer/focus.iss`, and uploads the resulting `FocusSetup-<version>.exe` as a GitHub Release asset. See [`operation.md`](./operation.md#packaging-and-releases) for the full details.

---

## Design system

The app uses a modern/minimal aesthetic — Figma/Raycast-style. Key principles:

- Clean white (light) / deep gray (dark) surfaces
- One accent colour: a cool blue-purple (approx `#6366F1`)
- Inter for UI text, JetBrains Mono for domain/path inputs
- Generous whitespace, no visual clutter
- No gradients, no shadows beyond subtle card borders
- Radix UI primitives for all interactive components (dialogs, dropdowns, toggles)
- All text in sentence case — no ALL CAPS, no Title Case labels

Refer to Figma designs (link TBD) for exact spacing, colours, and component specs.

---

## Contacts / ownership

| Role | Person / Link |
|------|--------------|
| Creator / lead | T (Bluebell Robotics) |
| GitHub repo | https://github.com/tobias-jermain/focusblocker |
| Open source licence | MIT |
