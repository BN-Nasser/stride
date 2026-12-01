# Stride

> Professional cross-platform productivity system built as a monorepo.

**Current version: 1.2.0** (source of truth: `apps/desktop/package.json`).

[![Monorepo](https://img.shields.io/badge/Monorepo-Turborepo-blue)](https://turbo.build/)
[![Package Manager](https://img.shields.io/badge/Package%20Manager-pnpm-orange)](https://pnpm.io/)
[![Desktop](https://img.shields.io/badge/Desktop-Electron-2f3241)](https://www.electronjs.org/)
[![Web](https://img.shields.io/badge/Web-Next.js-black)](https://nextjs.org/)
[![Mobile](https://img.shields.io/badge/Mobile-Expo-1b1f23)](https://expo.dev/)
[![Backend](https://img.shields.io/badge/Backend-Firebase-ffca28)](https://firebase.google.com/)

Stride is a full productivity platform for managing daily life in one place:
tasks, subtasks, habits, courses, notes, progress analytics, and cross-device sync.

## Contents

- [Project Overview](#project-overview)
- [Core Capabilities](#core-capabilities)
- [Monorepo Architecture](#monorepo-architecture)
- [Technology Stack](#technology-stack)
- [Workspace Structure](#workspace-structure)
- [Data Model and Sync](#data-model-and-sync)
- [Getting Started](#getting-started)
- [Environment Variables](#environment-variables)
- [Scripts](#scripts)
- [Development Workflow](#development-workflow)
- [Build, Packaging, and Release](#build-packaging-and-release)
- [CI/CD Workflows](#cicd-workflows)
- [Roadmap Ideas](#roadmap-ideas)
- [Author](#author)

## Project Overview

Stride is implemented as a pnpm + Turborepo monorepo with 3 clients sharing the same domain logic:

- Desktop app (Electron + Vite + React)
- Web app (Next.js 14)
- Mobile app (Expo Router + React Native)

Shared business logic, types, and sync modules live inside `packages/shared`, allowing feature parity while avoiding duplicated logic.

## Core Capabilities

- Task management with nested recursive subtasks.
- Habit tracking with day-based completion maps.
- Course/session tracking with hierarchical progress.
- Notes with folders and rich content support.
- Folder/page organization for personal structure.
- Graph and stats settings for progress visualization.
- Theme, accent, language, and UI customization settings.
- Firebase authentication and Firestore cloud sync across platforms.

## Monorepo Architecture

```text
┌─────────────────────────────────────────────────────────────┐
│                         stride/                              │
├─────────────────────────────────────────────────────────────┤
│ apps/desktop   Electron + Vite + React                      │
│ apps/web       Next.js app + landing pages                  │
│ apps/mobile    Expo + Expo Router + React Native            │
│ packages/shared Shared types, stores, firebase helpers      │
└─────────────────────────────────────────────────────────────┘

Desktop/Web/Mobile
        │
        ▼
 @stride/shared
        │
        ▼
 Firebase (Auth + Firestore)
```

## Technology Stack

| Layer | Main Tech |
|---|---|
| Monorepo Orchestration | Turborepo |
| Package Management | pnpm |
| Desktop | Electron, Vite, React |
| Web | Next.js 14, React, Tailwind CSS |
| Mobile | Expo SDK 51, Expo Router, React Native |
| Shared Package | TypeScript, Zustand, Firebase helpers |
| Backend Services | Firebase Auth, Cloud Firestore |
| Desktop Packaging | electron-builder |
| Animation/UX (Web) | framer-motion, lenis |

## Workspace Structure

```text
stride/
├── apps/
│   ├── desktop/
│   ├── web/
│   └── mobile/
├── packages/
│   └── shared/
├── turbo.json
├── pnpm-workspace.yaml
├── package.json
└── .env.example
```

## Data Model and Sync

Stride uses a unified payload model (`StrideSyncPayload`) in `packages/shared/src/types/index.ts`, including:

- `tasks`
- `habitDefs` and `habits`
- `courseDefs`
- `notes`
- `folders` and `folderPages`
- `settings`
- `progress` and graph settings

Cloud sync pattern:

- Firebase Auth for user identity.
- Firestore document per user app scope: `users/{uid}/apps/my-life-pro`.
- Shared sync helpers in `packages/shared/src/firebase/sync.ts`.

## Getting Started

### Prerequisites

- Node.js 20+
- pnpm 9+ (project currently targets `pnpm@9.15.4`)
- Firebase project credentials
- For mobile native runs: Android Studio / Xcode setup for Expo

### Installation

```bash
git clone https://github.com/MO-NASSER9/stride.git
cd stride
pnpm install
cp .env.example .env
```

Fill all required Firebase variables in `.env`, then run:

```bash
pnpm dev
```

### Run specific app

```bash
pnpm dev:desktop
pnpm dev:web
pnpm dev:mobile
```

## Environment Variables

Defined in `.env.example`:

| Variable | Scope |
|---|---|
| `VITE_FIREBASE_API_KEY` | Desktop |
| `VITE_FIREBASE_AUTH_DOMAIN` | Desktop |
| `VITE_FIREBASE_PROJECT_ID` | Desktop |
| `VITE_FIREBASE_APP_ID` | Desktop |
| `NEXT_PUBLIC_SITE_URL` | Web canonical URL (SEO metadata, robots, sitemap) |
| `NEXT_PUBLIC_FIREBASE_API_KEY` | Web |
| `NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN` | Web |
| `NEXT_PUBLIC_FIREBASE_PROJECT_ID` | Web |
| `NEXT_PUBLIC_FIREBASE_APP_ID` | Web |
| `EXPO_PUBLIC_FIREBASE_API_KEY` | Mobile |
| `EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN` | Mobile |
| `EXPO_PUBLIC_FIREBASE_PROJECT_ID` | Mobile |
| `EXPO_PUBLIC_FIREBASE_APP_ID` | Mobile |
| `EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID` | Mobile Google Sign-In |

## Scripts

### Root scripts

| Command | Description |
|---|---|
| `pnpm dev` | Run all app dev tasks in parallel via Turbo |
| `pnpm dev:desktop` | Run only desktop app dev task |
| `pnpm dev:web` | Run only web app dev task |
| `pnpm dev:mobile` | Run only mobile app dev task |
| `pnpm build` | Build all workspace targets |
| `pnpm build:web` | Build web app only |
| `pnpm build:desktop` | Build desktop app only |
| `pnpm type-check` | Run workspace type checks |
| `pnpm lint` | Run workspace lint tasks |
| `pnpm format` | Format codebase with Prettier |
| `pnpm format:check` | Validate formatting |

### Desktop scripts (`apps/desktop`)

| Command | Description |
|---|---|
| `pnpm --filter desktop dev` | Vite dev server |
| `pnpm --filter desktop desktop:dev` | Run Electron + Vite in dev |
| `pnpm --filter desktop build` | Build Vite desktop frontend |
| `pnpm --filter desktop package:linux` | Build Linux installer/package |
| `pnpm --filter desktop package:win` | Build Windows installer |

### Web scripts (`apps/web`)

| Command | Description |
|---|---|
| `pnpm --filter web dev` | Next.js dev |
| `pnpm --filter web build` | Next.js production build |
| `pnpm --filter web start` | Start production server |

### Mobile scripts (`apps/mobile`)

| Command | Description |
|---|---|
| `pnpm --filter mobile start` | Expo dev server |
| `pnpm --filter mobile android` | Run Android build |
| `pnpm --filter mobile ios` | Run iOS build |
| `pnpm --filter mobile web` | Run Expo web target |

## Development Workflow

Recommended feature workflow across all platforms:

1. Update shared types first in `packages/shared/src/types/index.ts`.
2. Add/update shared business or sync logic in `packages/shared/src/firebase` and `packages/shared/src/store`.
3. Integrate UI changes inside each app (`apps/desktop`, `apps/web`, `apps/mobile`).
4. Validate with:

```bash
pnpm type-check
pnpm build
```

## Build, Packaging, and Release

Build all packages:

```bash
pnpm build
```

Create desktop artifacts:

```bash
pnpm --filter desktop package:linux
pnpm --filter desktop package:win
```

Create a release tag:

```bash
git tag v1.2.0
git push origin v1.2.0
```

## CI/CD Workflows

Active workflows, defined in the repository-root `.github/workflows`:

- `stride-build-checks.yml` - build checks: web build, Windows NSIS, Linux deb/AppImage, Android APK, and the node test suites (`scripts/ci-tests.sh`).
- `stride-test-build.yml` - Windows packaging check.

The workflow files under `stride/.github/workflows` (`build-desktop.yml`, `build-mobile.yml`, `deploy-web.yml`, `preview.yml`, `release.yml`) are legacy definitions; GitHub Actions only runs workflows from the repository-root `.github/workflows` directory, so they are inactive.

Typical required GitHub secrets/variables:

- `VERCEL_TOKEN`, `VERCEL_ORG_ID`, `VERCEL_PROJECT_ID` (if using Vercel)
- `EXPO_TOKEN` (EAS builds)
- Firebase public env vars used by web/mobile build jobs

## Roadmap Ideas

- Shared automated tests for `@stride/shared` domain logic.
- Unified end-to-end smoke flows for desktop/web/mobile.
- Feature flags and staged rollouts.
- Offline-first conflict-resolution enhancements.

## Author

| Field | Value |
|---|---|
| Name | Mohamed Nasser Abdul-Hadi |
| Title | AI & Software Engineer |
| Location | Egypt |
| Email | mohamed@users.noreply.github.com |
| GitHub | https://github.com/MO-NASSER9 |
| LinkedIn | https://linkedin.com/in/mohamed-nasser-7857702b2/ |


