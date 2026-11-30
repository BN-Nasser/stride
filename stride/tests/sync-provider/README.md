# Sync provider regression scenarios (manual harness)

These scripts check one thing: the "Unsaved changes" logic in the web and mobile `StrideProvider`
after cloud data is applied. They run the real provider code in headless Chrome.

## What they do NOT test
- The real sync engine (`useStrideCloudSync` is replaced by a stub that the test drives by hand).
- Firestore, Auth, MMKV, react-native or any native code (all stubbed in `stubs.ts`; react-native is replaced by DOM View/Text/Pressable because its index.js is Flow source that vite cannot parse).
- Timing races inside a running sync cycle, the extras layer, or the desktop app.
A pass here is not evidence that sync works end to end.

## Not part of CI
No package or lockfile was changed for this. You need these installed yourself:
- `pnpm install` in the repo root (provides `vite` through `apps/desktop` and `react` through `apps/web`)
- `puppeteer-core`, resolved from the directory you run the command in (`npm i --no-save puppeteer-core` there)
- A Chrome binary: set `CHROME=/path/to/chrome` (default `/usr/bin/google-chrome`)

## Run
    node build.mjs web && node run.mjs web
    node build.mjs mobile && node run.mjs mobile

Output is written to `.out/` (not committed). Scenarios S1 to S5 are in `run.mjs`.
Note: .out/ is build output; do not commit it.
