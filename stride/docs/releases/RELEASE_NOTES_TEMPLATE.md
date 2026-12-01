# Stride <version> - <phase name> (<date>)

## Highlights
<2-4 bullets a user cares about>

## What's new
### Desktop
- <item>
### Mobile (Android)
- <item>
### Web
- <item>

## Fixes
- <item>

## Verification
- Shared unit tests: PASS/FAIL (<n> files) - REAL
- Type-checks (shared, web, mobile): PASS/FAIL - REAL
- Builds: Android APK / Windows nsis / Linux deb+AppImage / web - REAL on CI
- NOT RUN: real devices, real Firestore/Google sign-in, notification
  delivery, WebView, Windows and Wayland end-to-end.

## Artifacts (sha256, first 16)
| File | sha256 | Size |
| --- | --- | --- |
| <name> | <hash> | <bytes> |

## Install notes
- Android: debug/unsigned APK; allow installs from unknown sources.
- Windows: unsigned installer; SmartScreen will warn (More info -> Run anyway).
- Linux: `sudo dpkg -i <file>.deb` or run the AppImage (`chmod +x`).

## Known issues / limits
- <item>
