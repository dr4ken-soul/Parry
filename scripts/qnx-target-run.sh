#!/usr/bin/env bash
# Boot the QNX 8.0 QEMU image built by scripts/qnx-target-image.sh and capture the
# target console output, which carries the real QNX measurements.
#
# The run is bounded by a timeout: the target script prints a marker when it is done.
set -uo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
SDP="${SDP:-$ROOT/qnx800}"
WORK="$ROOT/qnx/build/qemu-target"
TIMEOUT="${QNX_TARGET_TIMEOUT:-420}"

. "$SDP/qnxsdp-env.sh"

cd "$WORK" || exit 1

echo "== image options =="
mkqnximage --options 2>&1 | head -40 || true

echo "== generated build files =="
find output/build -maxdepth 2 -type f 2>/dev/null | head -30 || true

echo "== Parry files placed in the image =="
grep -a -n 'parry' output/inc/_ifs_files.inc 2>/dev/null | head -20 || true
grep -a -n 'parry' output/build/ifs.build 2>/dev/null | head -20 || true

echo "== booting with mkqnximage --run =="
timeout "$TIMEOUT" mkqnximage --run 2>&1 | tee "$WORK/console.log"
echo "mkqnximage --run exit: ${PIPESTATUS[0]}"

if ! grep -aq 'PARRY_TARGET_START' "$WORK/console.log" 2>/dev/null; then
  echo "== falling back to a direct emulator start =="
  IMAGE="$(find output -maxdepth 2 -type f -name 'disk-*' | head -1)"
  echo "image=$IMAGE"
  if [ -n "$IMAGE" ]; then
    timeout "$TIMEOUT" qemu-system-x86_64 \
      -machine q35 -accel tcg -m 2048 -smp 2 \
      -display none -serial stdio -monitor none \
      -net none \
      -drive file="$IMAGE",format=vmdk,if=ide \
      2>&1 | tee -a "$WORK/console.log"
  fi
fi

echo "== captured console =="
grep -a -E 'PARRY_TARGET_START|PARRY_LATENCY|PARRY_SCHED|PARRY_TARGET_END|decision|veto|pass|latency' \
  "$WORK/console.log" | head -60 || true
echo "PARRY_TARGET_RUN_DONE"
