<div align="center">

<img src="stride/apps/desktop/electron/assets/icon_512.png" width="128" alt="Stride icon">

# Stride

**Tasks, habits, notes, reading and focus — one calm, fast app for your whole day.**

Free forever. Local-first. English and Arabic (RTL). Dark and light themes.

[![Snap](https://img.shields.io/badge/Snap-stride--app-E95420)](#install)
[![APT](https://img.shields.io/badge/APT-ppa%3Abn--nasser%2Fapps-A81C3D)](#install)

</div>

![Stride Today](docs/screenshots/today.png)

## Install

### Snap (Ubuntu and any Snap distro)

```bash
sudo snap install stride-app
```

### APT / PPA (Ubuntu)

```bash
sudo add-apt-repository ppa:bn-nasser/apps
sudo apt update
sudo apt install stride
```

## What Stride does

- **Today** — your day at a glance: open tasks, today's plan, Daily Focus and Daily Habits rings.
- **Tasks** — Inbox, Next Stride, This Week (Saturday-Friday), Waiting, Someday, Done and a real Trash with restore.
- **Habits** — streaks and a daily ring.
- **Focus** — a calm timer with your last 7 days from real records.
- **Tracks** — branching lists for every project: a track can hold sub-tracks, and sub-tracks can branch again, always visible.
- **Notes** — folders and tracks, always visible.
- **Reading** — save links from anywhere with real previews; every section has its own To read, Done and Trash.
- **Stats and achievements** — numbers that always match the rows behind them.
- **Sync that respects you** — local-first, works fully offline. Light data syncs through Firebase (free tier); attachments go only to your own Google Drive folder, never to Firebase. If the free quota runs out, sync continues through Drive automatically.
- **AI assistants (MCP)** — connect Claude, Gemini CLI or Rafiq locally, read-only by default, approval before delete.
- **English by default, Arabic RTL.**

## Screenshots

| Tasks | Habits |
| --- | --- |
| ![Tasks](docs/screenshots/tasks.png) | ![Habits](docs/screenshots/habits.png) |

| Tracks, branching from inside | Track stages and sub-stages |
| --- | --- |
| ![Tracks](docs/screenshots/tracks.png) | ![Track stages](docs/screenshots/tracks-stages.png) |

| Stats and achievements | Focus |
| --- | --- |
| ![Stats](docs/screenshots/stats.png) | ![Focus](docs/screenshots/focus.png) |

| Notes | Settings |
| --- | --- |
| ![Notes](docs/screenshots/notes.png) | ![Settings](docs/screenshots/settings.png) |


## Privacy

Your data lives on your device first. Attachments are stored only in a Stride folder in your own Google Drive. The owner dashboard sees aggregate numbers only, never your private tasks or files.

## Development

The monorepo lives in [`stride/`](stride/README.md): Electron desktop app, Next.js web app, shared logic in `packages/shared`. Mobile direction is Capacitor with a mobile-adapted layout.

## License

GPL-3.0 — see [LICENSE](LICENSE).
