# Stride

Monorepo (pnpm workspaces, turbo) for the Stride planner: notes, tasks, courses, habits, calendar and a Quick Capture window.

| Path | What it is |
| --- | --- |
| `apps/desktop` | Electron + Vite + React app (version 1.1.57). Includes the Quick Capture window and device backup. |
| `apps/mobile` | Expo / React Native app (version 1.0.0). |
| `apps/web` | Next.js web app. |
| `packages/shared` | Shared TypeScript: store, types, utils, sync code. Consumed from source. |
| `tests/` | Node tests for shared code and the desktop capture code, plus a manual sync-provider harness (`tests/sync-provider/README.md`). |
| `scripts/` | Repo scripts. `gen-third-party-notices.mjs` writes `THIRD_PARTY_NOTICES.md`. |

This folder is the `stride/` folder of the repository. `stride_legacy` at the repository root is the old code.

## Setup

    pnpm install        # pnpm 9.15.4, run in this folder

There is no LICENSE file yet. The licence is not chosen.

## Tests

`tsx` is not a dependency of the repo. Install it where you like (for example `npm i -D tsx` in a scratch folder) and point to its binary.

Shared tests, run from this folder. Run them under more than one time zone, because several tests check day and week boundaries:

    TZ=America/Los_Angeles tsx --test packages/shared/src/utils/*.test.ts tests/shared/*.test.ts
    TZ=Africa/Cairo        tsx --test packages/shared/src/utils/*.test.ts tests/shared/*.test.ts

Desktop capture tests. `captureApply.test.mjs` needs the path alias for `@stride/shared`, so run it from `tests/desktop` with the tsconfig:

    cd tests/desktop
    tsx --tsconfig tsconfig.capture.json --test captureApply.test.mjs
    tsx --test quickCapture.main.test.mjs resetCoverage.test.mjs

Mobile type check (uses the TypeScript version installed in `apps/mobile`):

    cd apps/mobile && node_modules/.bin/tsc --noEmit -p .

## Build the desktop app

    cd apps/desktop
    npm run build            # vite build into dist/
    npm run desktop          # build, then start Electron
    npm run package:win      # Windows installer (electron-builder)
    npm run package:linux    # .deb

`npm run deploy*` runs `firebase deploy` and publishes. Do not run it unless you mean to release.

## Third-party notices

    node scripts/gen-third-party-notices.mjs

Run it after `pnpm install`. It lists production dependencies of desktop, mobile and shared with their licences and flags packages with no licence or a copyleft licence. Twemoji attribution is in `apps/desktop/THIRD_PARTY_LICENSES.md`.

## NOT RUN (never verified)

- Nothing was run on a real phone or tablet, in a packaged Electron build, or against a real Firestore project.
- Quick Capture, local notifications, the Quill toolbar and the backgrounds were never rendered on a device.
- Web `tsc` and `next build` were not run for the merged web code.
- The assumed notification and Z23 defaults were never approved.

## Known limits

- Sync pushes full payloads. A key removed locally is not deleted from the cloud. Two devices pushing at once can lose one write (read then write race).
- Excluded folder names still sync. Tasks without a folder count as notes root. New rules apply on the next sync.
- Mobile settings and the background are stored on the device only.
- Deleting a course drops its progress locally only. Cloud keys remain.
