# Focus

A lightweight Windows desktop app for blocking distracting websites and applications while you work.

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

Requires Node 18+, Rust (latest stable), and Windows 10 or later. The app needs admin privileges to write to the hosts file and modify firewall rules.

## License

MIT
