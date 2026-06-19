# Focus

A lightweight Windows desktop app for blocking distracting websites and applications while you work.

> **Status: v0.1 MVP scaffold.** Website rules, sessions (countdown + 5-minute
> disable delay), SQLite storage, dark/light mode, and the local blocking page
> are implemented. App (firewall) blocking, the scheduler, stats capture, and
> config import/export are planned for v0.2 — see the status table in
> [`CLAUDE.md`](./CLAUDE.md).

## What it does

Focus lets you create rules to block websites and apps on your local machine. When you start a session, those rules activate for the duration you set. That's about it.

- Block websites via the hosts file
- Block applications via Windows Firewall
- Time-limited sessions with a 5-minute disable delay
- No cloud, no analytics, no telemetry
- Everything stored locally in SQLite

## Who it's for

Power users who want to block distractions with precision and keep everything under their own control.

## Building

```bash
npm install
npm run tauri dev      # Development
npm run tauri build    # Build installer
```

Requires Node 20+, Rust (latest stable), and Windows 10 or later. **Run as
administrator** so the app can edit the hosts file — without elevation the UI
still launches but starting a session fails; the Settings screen shows the
current elevation status.

> The Rust toolchain is required for `tauri dev`/`tauri build`. The frontend
> alone builds with `npm run build`.

### Known limitation (v0.1)

Browsers reach blocked hosts on ports 80/443, so a blocked site currently gets a
connection refused rather than the page served on `127.0.0.1:7878`.
Transparently serving the page — and logging block events into the stats
dashboard — is a follow-up.

## License

MIT
