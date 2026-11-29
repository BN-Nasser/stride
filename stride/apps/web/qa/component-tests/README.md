# apps/web component tests (test-only)

Isolated jsdom checks of real web component sources. Nothing in the app imports this folder, so it is not part of any Next route or production bundle. It has its own `package.json`; it does not touch the repo's lockfile or the integration build.

## Run
Needs Node 22. From this folder:

    npm install
    npm test

`npm test` runs the stub-based suites. `npm run test:quill` runs the real-Quill suite (below). `npm test` bundles each `*.component.test.jsx` with esbuild into `.out/` and runs it. Pinned: react 18.3.1, react-dom 18.3.1, jsdom 31.0.1, @testing-library/react 14.3.1, esbuild 0.28.2.

## What runs
- `note-editor.component.test.jsx`: real `components/app/notes/note-editor.tsx` (with its real `noteDraftSaver.ts` and `noteSaveText.ts`). 9 tests: debounce save, note switch, unmount flush, remote update while typing, failed save with page-session wording and Apply edit, account A to B, return to A, sign out, Use current version.
- `sync-status.component.test.jsx`: real `components/app/SyncStatus.tsx` and `syncStatusText.ts`. 9 tests: signed out, idle, syncing, dirty, conflict, online/offline events, error detail toggle with aria-expanded and sr-only full text, error without message, Arabic.

## Stub limitations (what these tests do NOT prove)
`stubs.js` replaces `@stride/shared`, `@/lib/sync-ui`, `@/lib/i18n`, `lucide-react`; `dynamic-stub.js` replaces `next/dynamic`.
- The notes store and sync UI store are tiny hand-written stores, not the real zustand stores, StrideProvider, localStorage writer or Firebase sync. The provider's uid/localStorage transition is untested.
- react-quill-new is NOT loaded. The editor is a `<textarea>`, so real Quill behavior (for example onChange on programmatic setContents, toolbar, RTL) is untested.
- No next build, no type check (`.jsx`/`.js` files, outside tsc and next lint), no real browser, no layout or visual check.
- jsdom only. Debounce tests use real timers (about 600 ms waits), and React may print act() warnings from them.

## Real-Quill suite (`npm run test:quill`)
`real-quill.component.test.jsx` mounts the real `note-editor.tsx` with the real `react-quill-new` 3.8.3 and `quill` 2.0.3. These are the versions the repo declares in apps/web/package.json (`react-quill-new ^3.8.3`, `quill ^2.0.2`) and resolves in pnpm-lock.yaml (read from branch rafiq/web-parity; quill-delta 5.1.0). Pinned exactly in this folder's package.json. 7 tests in `real-quill.component.test.jsx` plus 4 in `real-quill-formats.component.test.jsx` (both run by `npm run test:quill`). The first file: mount without an edit, a value-prop change and `setContents(..., "api")` probe, observed `setContents` behavior, user edit, remote update, a pending edit across a note switch inside the debounce window, pending edit then unmount.

Observed with the pinned versions: a value-prop change does not call onChange; a direct `quill.setContents(..., "api")` does call onChange (source "api") and the editor saves it as an edit. The app never calls setContents, it only passes the value prop. `"bullet"` was removed from NOTE_EDITOR_FORMATS in note-editor.tsx: with it, Quill 2.0.3 logs `Cannot register "bullet" specified in "formats" config` and the output HTML is identical (bullet, ordered, rtl, align via formatLine, and pasted `<ul>` HTML). The formats file asserts that, and that the real NoteEditor mounts with no register warning.

Paste check: a plain jsdom `Event("paste")` carrying a minimal `clipboardData` (types, files, items, getData) is dispatched at the editor root, so Quill's own paste handler runs. jsdom has no ClipboardEvent or DataTransfer, so a real browser clipboard (OS clipboard, rich sources like Word or web pages, image paste) is not exercised.

jsdom shims (see real-quill.setup.js, loaded with `node -r` because quill touches `document` at import): window, document, navigator, Node, Element, HTMLElement, Text, Range, Event, KeyboardEvent, MutationObserver, getSelection, getComputedStyle, requestAnimationFrame, cancelAnimationFrame, DOMParser and every `HTML*Element` class (Quill's paste matchers need HTMLParagraphElement), all copied from jsdom 31. Edits are made with Quill's own API (`insertText(..., "user")`), not real keystrokes. jsdom has no layout, selection geometry, IME, paste, toolbar clicks or RTL rendering, so this is not equivalent to a browser. Toolbar button clicks (the `ql-list` buttons) are not exercised: formats are applied through Quill's `formatLine` API. Quill's CSS is stubbed out.
