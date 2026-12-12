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

# sudo resets PATH, so the tool path is resolved before privileges are dropped.
MKQNximage="$(command -v mkqnximage)"
echo "mkqnximage=$MKQNximage"

echo "== local and output trees =="
find local output -maxdepth 2 -type d 2>/dev/null | head -20 || true
find local -maxdepth 3 -type f 2>/dev/null | head -25 || true

echo "== mkqnximage qemu options =="
ls -l output/build/qemu_options 2>/dev/null || true
cat output/build/qemu_options 2>/dev/null || echo "(no qemu_options file)"

echo "== bridge configuration =="
sudo cat /etc/qemu/bridge.conf 2>/dev/null || echo "(no bridge.conf)"
ip link show br0 2>/dev/null || echo "(no br0)"

echo "== qemu command template inside mkqnximage =="
grep -rn "qemu-system" "$SDP/host/common/mkqnximage" 2>/dev/null | head -25 || true
grep -rn "qemu-system" "$SDP/host/common/bin/mkqnximage" 2>/dev/null | head -10 || true

echo "== Parry files placed in the image =="
grep -a -n 'parry' output/inc/_ifs_files.inc 2>/dev/null | head -20 || true

# mkqnximage --run expects a host bridge for the guest network. Parry's measurements do
# not need networking, but the bridge has to exist for the launcher to start.
if command -v brctl >/dev/null 2>&1; then
  sudo brctl addbr br0 >/dev/null 2>&1 || true
  sudo ip link set br0 up >/dev/null 2>&1 || true
  sudo ip addr add 172.31.1.1/24 dev br0 >/dev/null 2>&1 || true
fi

# QEMU attaches to the host bridge through qemu-bridge-helper, which has to be setuid
# root. Without it the emulator refuses to start with "not setuid".
HELPER="$(ls /usr/lib/qemu/qemu-bridge-helper 2>/dev/null || true)"
if [ -n "$HELPER" ]; then
  sudo chmod u+s "$HELPER" && echo "bridge helper: setuid ok"
fi
sudo mkdir -p /etc/qemu
if ! grep -q '^allow br0$' /etc/qemu/bridge.conf 2>/dev/null; then
  echo 'allow br0' | sudo tee -a /etc/qemu/bridge.conf >/dev/null 2>&1 || true
fi
echo 'bridge.conf:'
sudo cat /etc/qemu/bridge.conf 2>/dev/null || echo '(none)'
sudo brctl addbr br0 2>&1 | head -2 || true
sudo ip link set br0 up 2>&1 | head -2 || true
echo "== runimage launcher (lines 80-200) =="
sed -n "80,200p" "$SDP/host/common/mkqnximage/qemu/runimage" 2>/dev/null || echo "(no runimage)"

echo "== check-net (first 60 lines) =="
sed -n "1,60p" "$SDP/host/common/mkqnximage/qemu/check-net" 2>/dev/null || echo "(no check-net)"

echo "== host interfaces =="
ls /sys/class/net 2>/dev/null || true
sudo brctl addbr br0 2>&1 | head -3 || true
ls /sys/class/net 2>/dev/null || true
echo "== booting with mkqnximage --run =="sudo -E timeout "$TIMEOUT" "$MKQNximage" --run 2>&1 | tee "$WORK/console.log"
echo "mkqnximage --run exit: ${PIPESTATUS[0]}"

if ! grep -aq 'PARRY_TARGET_START' "$WORK/console.log" 2>/dev/null; then
  echo "== falling back to a direct emulator start =="
  IMAGE="$(find output -maxdepth 2 -type f -name 'disk-*' | head -1)"
  echo "image=$IMAGE"
  if [ -n "$IMAGE" ]; then
    # Reuse the emulator options that mkqnximage generated, then attach the console.
    mapfile -t QOPTS < <(grep -a '^-' output/build/qemu_options 2>/dev/null || true)
    echo "qemu_opts=${QOPTS[*]:-<none>}"
    timeout "$TIMEOUT" qemu-system-x86_64 "${QOPTS[@]}" \
      -display none -serial stdio -monitor none \
      -drive file="$IMAGE",format=vmdk,if=ide \
      2>&1 | tee -a "$WORK/console.log"
  fi
fi

if ! grep -aq 'PARRY_TARGET_START' "$WORK/console.log" 2>/dev/null; then
  echo "== trying the mkqnximage runimage launcher directly =="
  ( cd "$WORK" && HOST_UNAME=Darwin timeout "$TIMEOUT" bash "$SDP/host/common/mkqnximage/qemu/runimage" 2>&1 ) | tee -a "$WORK/console.log"
fi

echo "== captured console =="grep -a -E 'PARRY_TARGET_START|PARRY_LATENCY|PARRY_SCHED|PARRY_TARGET_END|decision|veto|pass|latency' \
  "$WORK/console.log" | head -60 || true
echo "PARRY_TARGET_RUN_DONE"
