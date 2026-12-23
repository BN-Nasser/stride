#!/usr/bin/env bash
# D1: run the node test suites in CI. Pure node/tsx; no Firebase, no network beyond the npx tsx fetch.
# Note: no "grep -q" under pipefail (SIGPIPE makes printf fail the pipeline); use grep -c instead.
set -uo pipefail
cd "$(dirname "$0")/.."
TSX=(npx -y tsx@4.23.15)
total_pass=0
total_fail=0
failed_files=""
run_file() {
  # First argument is the directory to run from, so a suite that imports app code resolves that
  # app's own node_modules (react, react-dom) instead of only the workspace root.
  local cwd="$1"; shift
  local f="$1"; shift
  local out p fl has_pass
  out=$(cd "$cwd" && "${TSX[@]}" "$@" --test "$f" 2>&1)
  p=$(printf '%s\n' "$out" | grep -E '^# pass ' | awk '{print $3}')
  fl=$(printf '%s\n' "$out" | grep -E '^# fail ' | awk '{print $3}')
  has_pass=$(printf '%s\n' "$out" | grep -cE '^# pass ' || true)
  if [ -z "${fl:-}" ] || [ "$has_pass" = "0" ]; then
    # no clean TAP summary (flake or crash): retry once before counting
    out=$(cd "$cwd" && "${TSX[@]}" "$@" --test "$f" 2>&1)
    p=$(printf '%s\n' "$out" | grep -E '^# pass ' | awk '{print $3}')
    fl=$(printf '%s\n' "$out" | grep -E '^# fail ' | awk '{print $3}')
    has_pass=$(printf '%s\n' "$out" | grep -cE '^# pass ' || true)
  fi
  p=${p:-0}; fl=${fl:-0}
  if [ "$fl" != "0" ] || [ "$has_pass" = "0" ]; then
    failed_files="$failed_files $f"
    echo "FAIL $f"
    printf "%s\n" "$out" | tail -60
  fi
  total_pass=$((total_pass+p))
  total_fail=$((total_fail+fl))
}
for f in packages/shared/src/utils/*.test.ts packages/shared/src/utils/*.test.mts packages/shared/src/utils/*.test.mjs \
         packages/shared/src/firebase/*.test.ts \
         tests/shared/*.test.ts tests/shared/*.test.mts tests/shared/*.test.mjs tests/shared/*.test.tsx \
         apps/desktop/src/utils/backupKeys.stickyGuard.test.mjs; do
  [ -e "$f" ] && run_file . "$f"
done
# Desktop popup model + SSR markup tests (no DOM library; react/react-dom resolve from apps/desktop).
for f in apps/desktop/src/components/TaskBoard/reminderPopup.test.mjs \
         apps/desktop/src/components/common/auroraCard.test.mjs; do
  [ -e "$f" ] && run_file . "$f"
done
# tests/desktop imports "@stride/shared", which no workspace package on its resolution path
# links (root package.json does not depend on it). Map the specifier to source, exactly as
# the capture tests document: TSX_TSCONFIG_PATH=tests/desktop/tsconfig.capture.json.
for f in tests/desktop/*.test.mjs; do
  [ -e "$f" ] && TSX_TSCONFIG_PATH="$PWD/tests/desktop/tsconfig.capture.json" run_file . "$f"
done
for f in apps/web/lib/*.test.ts; do
  [ -e "$f" ] && run_file . "$f" --tsconfig apps/web/tsconfig.json
done
echo "suites: pass=$total_pass fail=$total_fail"
if [ -n "$failed_files" ]; then
  echo "failed files:$failed_files"
  exit 1
fi
