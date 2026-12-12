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

echo "== Parry files placed in the image =="
grep -a -n 'parry' output/inc/_ifs_files.inc 2>/dev/null | head -20 || true

echo "== startup script in the generated build =="
grep -a -n 'startup-script' output/build/ifs.build 2>/dev/null | head -10 || true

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

echo "== booting with mkqnximage --run =="
rm -f output/qemu.out
sudo -E "$MKQNximage" --run >/dev/null 2>&1 &
RUN_PID=$!

# The guest console is written to output/qemu.out by the headless launcher.
for _ in $(seq 1 30); do
  if grep -aq 'PARRY_TARGET_END' output/qemu.out 2>/dev/null; then break; fi
  sleep 10
done
sudo -E "$MKQNximage" --stop >/dev/null 2>&1 || true
wait "$RUN_PID" 2>/dev/null || true

if [ -s output/qemu.out ]; then
  cp output/qemu.out "$WORK/console.log"
  echo "== guest console =="
  cat "$WORK/console.log"
else
  echo "== guest console was empty; starting the emulator directly =="
  timeout "$TIMEOUT" qemu-system-x86_64 \
    -smp 2 --cpu max -m 2048 \
    -drive file=output/disk-qemu.vmdk,if=ide,id=drv0 \
    -pidfile output/qemu.pid -nographic \
    -kernel output/ifs.bin \
    -serial mon:stdio \
    -object rng-random,filename=/dev/urandom,id=rng0 -device virtio-rng-pci,rng=rng0 \
    2>&1 | tee "$WORK/console.log"
fi

echo "== captured console =="
grep -a -E 'PARRY_TARGET_START|PARRY_LATENCY|PARRY_SCHED|PARRY_TARGET_END|decision|veto|pass|latency' \
  "$WORK/console.log" | head -60 || true
echo "PARRY_TARGET_RUN_DONE"
