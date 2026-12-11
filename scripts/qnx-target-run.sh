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

cd "$WORK"

# mkqnximage --run wants a bridged host network. Parry's measurements do not need
# networking, so the emulator is started directly with the image produced by the build
# and the console attached to stdout.
IMAGE="$(find "$WORK" -maxdepth 3 -type f \( -name 'disk-*' -o -name '*.qcow2' -o -name '*.raw' \) | head -1)"
if [ -z "$IMAGE" ]; then
  echo "PARRY_TARGET_NO_IMAGE"
  exit 1
fi
echo "image=$IMAGE"

KERNEL="$(find "$WORK" -maxdepth 4 -type f \( -name 'startup-*' -o -name '*.elf' \) | head -5)"
echo "kernels=$KERNEL"

# Fall back to the launch command that mkqnximage generated, if there is one.
LAUNCH="$(find "$WORK" -maxdepth 3 -type f -name '*.sh' | xargs grep -l 'qemu-system' 2>/dev/null | head -1)"
echo "launch_script=${LAUNCH:-none}"

echo "== booting =="
if [ -n "$LAUNCH" ]; then
  timeout "$TIMEOUT" bash "$LAUNCH" 2>&1 | tee "$WORK/console.log"
else
  timeout "$TIMEOUT" qemu-system-x86_64 \
    -machine q35 -accel tcg -m 2048 -smp 2 \
    -nographic -serial mon:stdio -display none \
    -net none \
    -drive file="$IMAGE",format=raw,if=virtio \
    2>&1 | tee "$WORK/console.log"
fi

echo "== captured console =="
grep -a -E 'PARRY_TARGET_START|PARRY_LATENCY|PARRY_SCHED|PARRY_TARGET_END|decision|veto|pass|latency' \
  "$WORK/console.log" | head -60 || true
echo "PARRY_TARGET_RUN_DONE"
