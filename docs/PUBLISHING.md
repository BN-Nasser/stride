# Publishing Stride

## Snap (Snapcraft)
1. Register the name `stride` under the publisher account (mohamednasser2001).
2. Build: `snapcraft` at repo root (uses `snap/snapcraft.yaml`), or
   electron-builder snap target in `stride/apps/desktop`.
3. Upload: `snapcraft upload --release=stable stride-app_1.2.1_amd64.snap`
4. Store listing: icon `stride/apps/desktop/electron/assets/icon_512.png`,
   screenshots from `docs/screenshots/` (real app captures). The store
   allows 5: `today.png`, `tasks.png`, `habits.png`, `reading.png`, and
   `tracks-stages.png` (Tracks/courses with each course's progress
   percentage and progress bar).

## APT (Launchpad PPA)
PPA: `ppa:bn-nasser/apps` (same PPA as Rukn).
Source package files: `stride/apps/desktop/packaging/debian/`.
Launchpad builders have no network: vendor node_modules in the orig tarball
or ship the prebuilt linux-unpacked tree, then `dput ppa:bn-nasser/apps`.
Install for users:
  sudo add-apt-repository ppa:bn-nasser/apps
  sudo apt update && sudo apt install stride
