# Stride release checklist (per phase)

One release per phase, published on the PUBLIC repo `BN-Nasser/stride-releases`
(source stays private in `BN-Nasser/stride`). Zero cost: no paid signing, no
stores, no deploys. Nothing lands on `main` without Mohamed's explicit OK.

## Phase definition (from the 12:14 phase plan, relayed)
- P1 Release 1 "Core": everything landed so far (notes parity, selective sync,
  Quick Capture, week Sat-Thu/Fri weekend, icons, backgrounds on desktop;
  calendar, kanban/timeline, add-bar, multi-select, mobile settings, local
  notifications, backgrounds on mobile).
- P2 Release 2 "Courses and notes": C1 course actions on mobile, N1 Quill 2 +
  N2 toolbar on mobile, remaining parity items (W2, N3-N5 wiring).
- P3 Release 3 "Native": C-C mobile Quick Capture JS, C-D Android native
  (Kotlin), polishing, store readiness as a separate checklist (NOT zero cost:
  Play needs a paid developer account, MS Store/Snap have their own steps).

## Before the build
- [ ] Version numbers aligned and applied with `bump-version.mjs` on the line
      (Mohamed decides the version; desktop 1.1.57 vs mobile 1.0.0 need one
      scheme). Record the final version in the release notes.
- [ ] LICENSE and THIRD_PARTY_NOTICES present (Quill 2 is BSD-3-Clause; see
      `packages/shared/assets/quill/LICENSE.quill.txt`).
- [ ] CI workflow green on the line: Linux deb + AppImage (ubuntu),
      Windows nsis (windows-latest), web build. (Android APK job: DEFERRED -
      the mobile app is parked until the final stage per Mohamed, 30 Nov.)
- [ ] `node scripts/verify-phase.mjs` passes on the release commit:
      shared tests, tsc (shared/web/mobile), artifact sha list.

## Build (CI produces the distributables)
- [ ] Download the CI artifacts: Windows nsis installer (unsigned -
      SmartScreen will warn), Linux deb + AppImage. (Android APK: deferred
      with the mobile stage.)
- [ ] Re-hash downloaded artifacts and compare against the CI/verify list.
- [ ] Record sha256 (first 16 hex chars) of every published file in the
      release notes.

## Publish (Rafiq's side: Mohamed's GitHub login + GitHub Mobile approval)
- [ ] Create one GitHub release on `BN-Nasser/stride-releases` per phase
      (tag like `phase-1` / `vX.Y.Z`), notes from `RELEASE_NOTES_TEMPLATE.md`.
- [ ] Upload the artifacts. No source code, no workflows, no secrets.
- [ ] State honestly: REAL (ran) vs NOT RUN. Known NOT RUN for every phase so
      far: real devices, real Firestore/Google sign-in, notification delivery,
      WebView, Windows and Wayland end-to-end, stores, mobile app (deferred
      to the final stage).

## Explicitly out of scope (zero-cost rule)
- Paid signing certificates, Play Store / MS Store / Snap publishing, macOS
  builds (no Mac runner), deploys of any web build.
