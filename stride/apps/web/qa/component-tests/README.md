# apps/web component tests (test-only)

Isolated jsdom checks of real web component sources. Nothing in the app imports this folder, so it is not part of any Next route or production bundle. It has its own `package.json`; it does not touch the repo's lockfile or the integration build.

## Run
Needs Node 22. From this folder:

    npm install
    npm test

`npm test` bundles each `*.component.test.jsx` with esbuild into `.out/` and runs it. Pinned: react 18.3.1, react-dom 18.3.1, jsdom 31.0.1, @testing-library/react 14.3.1, esbuild 0.28.2.

## What runs
- `note-editor.component.test.jsx`: real `components/app/notes/note-editor.tsx` (with its real `noteDraftSaver.ts` and `noteSaveText.ts`). 9 tests: debounce save, note switch, unmount flush, remote update while typing, failed save with page-session wording and Apply edit, account A to B, return to A, sign out, Use current version.
- `sync-status.component.test.jsx`: real `components/app/SyncStatus.tsx` and `syncStatusText.ts`. 9 tests: signed out, idle, syncing, dirty, conflict, online/offline events, error detail toggle with aria-expanded and sr-only full text, error without message, Arabic.

## Stub limitations (what these tests do NOT prove)
`stubs.js` replaces `@stride/shared`, `@/lib/sync-ui`, `@/lib/i18n`, `lucide-react`; `dynamic-stub.js` replaces `next/dynamic`.
- The notes store and sync UI store are tiny hand-written stores, not the real zustand stores, StrideProvider, localStorage writer or Firebase sync. The provider's uid/localStorage transition is untested.
- react-quill-new is NOT loaded. The editor is a `<textarea>`, so real Quill behavior (for example onChange on programmatic setContents, toolbar, RTL) is untested.
- No next build, no type check (`.jsx`/`.js` files, outside tsc and next lint), no real browser, no layout or visual check.
- jsdom only. Debounce tests use real timers (about 600 ms waits), and React may print act() warnings from them.
