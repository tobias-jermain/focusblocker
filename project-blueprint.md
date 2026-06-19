# Focus — Project Blueprint

> A lightweight, open-source Windows focus tool with a modern UI. Block websites by subdomain and apps by firewall rule. No network interference, no cloud, no bloat.

---

## 1. Project identity

| Field | Value |
|-------|-------|
| **Name** | Focus |
| **Tagline** | Block what drags you. Keep what drives you. |
| **Type** | Desktop app (Windows-first, macOS path later) |
| **Open source** | Yes — MIT licence |
| **Target user** | Power users who want precise, self-managed distraction blocking |
| **Philosophy** | Lightweight but intentional. No hand-holding, no presets, no analytics dashboards. You define the rules. |

---

## 2. Core features (v1 scope)

### 2.1 Blocking engine
- **Website blocking** — modifies `C:\Windows\System32\drivers\etc\hosts` directly
  - Supports top-level domains: `youtube.com`
  - Supports subdomains: `shorts.youtube.com`, `music.youtube.com`
  - Each rule specifies which subdomains to block and which to exclude
- **App blocking** — adds/removes Windows Firewall outbound rules via `netsh advfirewall`
  - User points to an `.exe`, Focus adds a named firewall rule
  - Removed when session ends or rule is disabled
- **Both require elevated privileges** — app requests UAC elevation on first launch and persists token

### 2.2 Rules
- A **rule** is a named blocking configuration: a domain (with subdomain choices) or an app (via `.exe` path)
- Rules can be toggled on/off manually or tied to sessions/schedules
- No preset lists — user builds their own
- Rules stored in local SQLite database

### 2.3 Sessions
- A **session** is a named, timed focus block (e.g. "Deep work — 90 min")
- Sessions activate a subset of rules for a set duration
- Simple: start → timer counts down → alert when done
- During a session, disabling rules requires a 5-minute delay (friction, not a lock)
- No Pomodoro, no break timer — just clean, honest countdown

### 2.4 Scheduler
- Rules can have detailed time-based schedules independent of sessions
- Scheduler supports:
  - Day-of-week selection
  - Time ranges (e.g. 09:00–17:30)
  - Multiple ranges per rule per day
- Scheduler runs in background via Windows Task Scheduler integration (or persistent Tauri background thread)

### 2.5 Custom blocking page
- When a blocked website is visited, user sees a custom page
- Default: clean, branded page ("This was blocked by Focus")
- User can customise: headline, body text, optionally a link ("Open my task list")
- Served via localhost redirect (hosts file maps blocked domains → 127.0.0.1, local server intercepts)

### 2.6 Stats (simple)
- Local SQLite log of:
  - Blocks triggered (domain, timestamp)
  - Sessions started/completed
- Dashboard surface: blocks today, sessions this week, top blocked domain
- No trend graphs, no export — just enough to feel the data

### 2.7 Config export/import
- Export all rules + schedules + session definitions as a single JSON file
- Import restores full state
- Format is human-readable for manual editing

---

## 3. Tech stack

### 3.1 Desktop framework
**Tauri 2.x** (Rust backend + React frontend)

- Binary size: ~8–15MB installed
- RAM idle: ~50–80MB
- Tauri handles: system tray, window management, IPC between Rust and JS
- Chosen over Electron for performance and native Windows integration

### 3.2 Frontend
| Layer | Choice |
|-------|--------|
| UI framework | React 18 + TypeScript |
| Styling | Tailwind CSS v4 |
| Component library | Radix UI primitives (headless, accessible) |
| Icons | Lucide React |
| Fonts | Inter (UI), JetBrains Mono (code/domain inputs) |
| Routing | TanStack Router (lightweight, type-safe) |
| State | Zustand (minimal, no Redux overhead) |

### 3.3 Backend (Rust/Tauri commands)
| Concern | Approach |
|---------|----------|
| Hosts file write | Rust file I/O with UAC elevation via `runas` |
| Firewall rules | `std::process::Command` calling `netsh advfirewall` |
| SQLite | `tauri-plugin-sql` with SQLite driver |
| Background scheduling | Tauri background thread polling schedule table |
| Local HTTP server | Tiny Axum server on `127.0.0.1:7878` serving blocking page |

### 3.4 Persistence
- Single SQLite database at `%APPDATA%\Focus\focus.db`
- Tables: `rules`, `sessions`, `schedules`, `logs`, `settings`
- WAL mode enabled for concurrent read/write

### 3.5 Elevation strategy
- App requests UAC on launch if not already elevated
- Alternatively: split into two processes — a privileged background service + an unprivileged UI (preferred for UX)
- Background service registered as a Windows Service, starts on login
- UI communicates with service via named pipe

---

## 4. Architecture diagram

```
┌─────────────────────────────────────────┐
│              Focus UI (Tauri)           │
│         React + TypeScript + Tailwind   │
│                                         │
│  Dashboard  │  Rules  │  Sessions       │
│  Scheduler  │  Settings               │
└────────────────────┬────────────────────┘
                     │ IPC (Tauri commands)
┌────────────────────▼────────────────────┐
│         Focus Service (Rust)            │
│         Runs elevated, on login         │
│                                         │
│  ┌──────────────┐  ┌──────────────────┐ │
│  │  Hosts file  │  │  Firewall rules   │ │
│  │  manager     │  │  (netsh)          │ │
│  └──────────────┘  └──────────────────┘ │
│  ┌──────────────┐  ┌──────────────────┐ │
│  │  Scheduler   │  │  Local HTTP       │ │
│  │  (cron-like) │  │  (blocking page)  │ │
│  └──────────────┘  └──────────────────┘ │
│  ┌──────────────────────────────────┐   │
│  │  SQLite (rules, logs, schedules) │   │
│  └──────────────────────────────────┘   │
└─────────────────────────────────────────┘
```

---

## 5. Screen inventory

| Screen | Purpose |
|--------|---------|
| **Dashboard** | Session status, today's stats, quick start session |
| **Rules** | Create, edit, toggle rules (websites + apps) |
| **Sessions** | Define and launch named focus sessions |
| **Scheduler** | Map rules to time/day slots |
| **Settings** | Custom block page, export/import, theme, elevation |

---

## 6. Data model

### Rules table
```sql
CREATE TABLE rules (
  id          TEXT PRIMARY KEY,
  name        TEXT NOT NULL,
  type        TEXT NOT NULL CHECK(type IN ('website', 'app')),
  target      TEXT NOT NULL,       -- domain or .exe path
  subdomains  TEXT,                -- JSON array of blocked subdomains
  exceptions  TEXT,                -- JSON array of allowed subdomains
  enabled     INTEGER DEFAULT 1,
  created_at  TEXT DEFAULT (datetime('now'))
);
```

### Sessions table
```sql
CREATE TABLE sessions (
  id          TEXT PRIMARY KEY,
  name        TEXT NOT NULL,
  duration_s  INTEGER NOT NULL,    -- duration in seconds
  rule_ids    TEXT NOT NULL,       -- JSON array of rule IDs
  created_at  TEXT DEFAULT (datetime('now'))
);
```

### Schedules table
```sql
CREATE TABLE schedules (
  id          TEXT PRIMARY KEY,
  rule_id     TEXT NOT NULL REFERENCES rules(id),
  days        TEXT NOT NULL,       -- JSON array: ["mon","tue","wed"]
  start_time  TEXT NOT NULL,       -- "09:00"
  end_time    TEXT NOT NULL        -- "17:30"
);
```

### Logs table
```sql
CREATE TABLE logs (
  id          TEXT PRIMARY KEY,
  rule_id     TEXT REFERENCES rules(id),
  event       TEXT NOT NULL CHECK(event IN ('blocked', 'session_start', 'session_end')),
  detail      TEXT,                -- domain or app name
  occurred_at TEXT DEFAULT (datetime('now'))
);
```

---

## 7. MVP scope (v0.1)

The minimum viable product should prove the core loop: **add a rule → start a session → get blocked**.

### In scope for v0.1
- [ ] Tauri app scaffold with React + Tailwind
- [ ] Dashboard screen (static for now)
- [ ] Rules screen — add/edit/delete website rules (hosts file only)
- [ ] Hosts file read/write (Rust, elevated)
- [ ] Session start/stop with countdown timer
- [ ] 5-minute delay on mid-session disable
- [ ] SQLite setup with rules + sessions tables
- [ ] Local HTTP server serving default blocking page
- [ ] Dark + light mode, system preference detection
- [ ] Taskbar presence (normal window)

### Out of scope for v0.1
- App (firewall) blocking
- Scheduler
- Custom blocking page editor
- Stats
- Config export/import
- macOS

### Target for v0.2
- App blocking via firewall rules
- Scheduler (time/day rules)
- Stats dashboard
- Config export/import
- Custom blocking page

---

## 8. File structure

```
focus/
├── src-tauri/
│   ├── src/
│   │   ├── main.rs              # Tauri entry, command registration
│   │   ├── hosts.rs             # Hosts file read/write
│   │   ├── firewall.rs          # netsh firewall rule management
│   │   ├── scheduler.rs         # Background scheduling thread
│   │   ├── db.rs                # SQLite setup + queries
│   │   ├── server.rs            # Local blocking page HTTP server
│   │   └── commands/
│   │       ├── rules.rs
│   │       ├── sessions.rs
│   │       └── logs.rs
│   ├── Cargo.toml
│   └── tauri.conf.json
│
├── src/
│   ├── main.tsx                 # React entry
│   ├── App.tsx                  # Router + theme provider
│   ├── routes/
│   │   ├── dashboard.tsx
│   │   ├── rules.tsx
│   │   ├── sessions.tsx
│   │   ├── scheduler.tsx
│   │   └── settings.tsx
│   ├── components/
│   │   ├── RuleCard.tsx
│   │   ├── SessionTimer.tsx
│   │   ├── StatCard.tsx
│   │   └── ...
│   ├── store/
│   │   └── focus.ts             # Zustand store
│   ├── lib/
│   │   └── tauri.ts             # Typed Tauri command wrappers
│   └── styles/
│       └── globals.css
│
├── blocking-page/
│   └── index.html               # Served by local HTTP server
│
├── README.md
├── project-blueprint.md
└── CLAUDE.md
```

---

## 9. Naming conventions

| Element | Convention | Example |
|---------|-----------|---------|
| Rust files | snake_case | `hosts.rs`, `firewall.rs` |
| Rust functions | snake_case | `write_hosts_file()` |
| React components | PascalCase | `RuleCard.tsx` |
| React hooks | camelCase, use- prefix | `useSession()` |
| Tauri commands | snake_case | `add_rule`, `start_session` |
| Database columns | snake_case | `rule_id`, `created_at` |
| CSS classes | Tailwind utilities only | — |
| Git branches | kebab-case, prefixed | `feat/hosts-blocking`, `fix/session-timer` |
| Git commits | Conventional Commits | `feat: add hosts file writer` |

---

## 10. Open questions (to resolve before v0.2)

1. **Windows Service vs elevated main process** — service is cleaner UX (no UAC prompt on every launch) but adds installation complexity. Decide before implementing app blocking.
2. **Hosts file conflict handling** — if another tool also modifies hosts, how does Focus reconcile? (Suggest: section-tagged block with `# Focus managed` comments)
3. **Subdomain blocking UX** — how does the user specify "block shorts.youtube.com but allow music.youtube.com"? Needs careful rule editor design.
4. **macOS path** — hosts file approach is identical on macOS; firewall approach differs (use `pfctl`). Design Rust layer to be OS-abstracted from day one.
