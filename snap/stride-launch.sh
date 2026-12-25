#!/bin/sh
# Chromium/Electron cannot create shared memory in /dev/shm under strict
# Snap confinement (Permission denied, SIGTRAP). Point temp files at the
# snap's own writable area and disable /dev/shm usage.
export TMPDIR="${SNAP_USER_COMMON:-$HOME/snap/stride-app/common}/tmp"
mkdir -p "$TMPDIR"
exec "$SNAP/stride" --no-sandbox --disable-dev-shm-usage --disable-gpu-sandbox "$@"
