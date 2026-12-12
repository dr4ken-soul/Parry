#!/usr/bin/env bash
# Build a QNX 8.0 x86_64 QEMU image that contains the Parry binaries and a startup
# script that runs the real target measurements.
#
# Environment:
#   SDP     - QNX SDP 8.0 installation root (contains qnxsdp-env.sh)
#   QSC     - qnxsoftwarecenter_clt path
#   MYQNX_USER / MYQNX_PASSWORD - myQNX credentials
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
SDP="${SDP:-$ROOT/qnx800}"
QSC="${QSC:-$ROOT/qnxinstall/qnxsoftwarecenter/qnxsoftwarecenter_clt}"
WORK="$ROOT/qnx/build/qemu-target"
BIN="$ROOT/qnx/build/qnx-x86_64"

. "$SDP/qnxsdp-env.sh"

echo "== SDP toolchain =="
command -v qcc
qcc -V 2>&1 | head -5

# The QNX Emulator quickstart package supplies the startup scripts and drivers that
# mkqnximage needs for a QEMU target. It is part of the SDP package set, so it is
# installed with the Software Center client using the same myQNX licence.
if [ -x "$QSC" ] && [ -n "${MYQNX_USER:-}" ]; then
  echo "== Ensuring the QEMU quickstart package is installed =="
  ( cd "$ROOT/qnxinstall/qnxsoftwarecenter" && "$QSC" -destination "$SDP" \
      -installPackage com.qnx.qnx800.quickstart.qemu \
      -myqnx.user="$MYQNX_USER" -myqnx.password="$MYQNX_PASSWORD" ) || \
    echo "quickstart package install reported a problem; continuing"
fi

echo "== Generating the image build tree =="
rm -rf "$WORK"
mkdir -p "$WORK"
cd "$WORK"
mkqnximage --type=qemu --arch=x86_64 --graphics=no --noprompt

echo "== Generated tree =="
find "$WORK" -maxdepth 3 -type f | head -40 || true

# Copy the Parry binaries into the image build directory.
cp "$BIN/parry_latency" "$BIN/parry_sched_stress" "$BIN/parry_sim" \
   "$BIN/parry_qnx_devctl_test" "$BIN/parry_resmgr" "$WORK/"

# Startup script executed by the QNX target on boot. It runs the real measurements and
# prints their JSON on the console, which is captured from the serial port.
cat > "$WORK/parry_start.sh" <<'SH'
#!/bin/sh
echo "PARRY_TARGET_START"
uname -a
/parry_latency --output /tmp/parry-latency.json
echo "PARRY_LATENCY_BEGIN"
cat /tmp/parry-latency.json
echo "PARRY_LATENCY_END"
/parry_sched_stress --output /tmp/parry-sched.json
echo "PARRY_SCHED_BEGIN"
cat /tmp/parry-sched.json
echo "PARRY_SCHED_END"
/parry_sim --scenario collision --steps 3
echo "PARRY_SIM_END"
# Resource manager + device control path: the guard runs as /dev/parry and the
# devctl client exercises passthrough, limits, veto, stats and latency.
echo "PARRY_RESMGR_BEGIN"
: > /tmp/parry-backend.bin
/parry_resmgr --backend /tmp/parry-backend.bin --sporadic > /tmp/parry-resmgr.log 2>&1 &
RESMGR_PID=$!
sleep 12
echo "PARRY_RESMGR_LOG_BEGIN"
cat /tmp/parry-resmgr.log 2>/dev/null
echo "PARRY_RESMGR_LOG_END"
ls -l /dev/parry 2>&1 | head -2
/parry_qnx_devctl_test /tmp/parry-backend.bin
DEVCTL_EXIT=$?
echo "PARRY_DEVCTL_EXIT=$DEVCTL_EXIT"
kill $RESMGR_PID 2>/dev/null
echo "PARRY_RESMGR_END"
echo "PARRY_TARGET_END"
SH
chmod +x "$WORK/parry_start.sh"

# Add the binaries and the startup script to the IFS, and make Parry the startup script.
SNIPPET="$WORK/local/snippets/ifs_files.custom"
mkdir -p "$(dirname "$SNIPPET")"
{
  echo "[perms=555] /parry_latency=./parry_latency"
  echo "[perms=555] /parry_sched_stress=./parry_sched_stress"
  echo "[perms=555] /parry_sim=./parry_sim"
  echo "[perms=555] /parry_qnx_devctl_test=./parry_qnx_devctl_test"
  echo "[perms=555] /parry_resmgr=./parry_resmgr"
  echo "[perms=555] /parry_start.sh=./parry_start.sh"
  echo "[+script] startup-script=parry_start.sh"
} >> "$SNIPPET"

echo "== Building the image =="
mkqnximage --noprompt --build || mkqnximage --noprompt --build --force

echo "== Parry files in the generated build =="
grep -a -n 'parry' "$WORK/output/inc/_ifs_files.inc" 2>/dev/null | head -20 || true
grep -a -n 'parry_start' "$WORK/output/build/ifs.build" 2>/dev/null | head -10 || true

echo "== Image output =="
find "$WORK" -maxdepth 3 \( -name '*.qcow2' -o -name 'disk-*' -o -name '*.raw' -o -name '*.img' \) -print
find "$WORK" -maxdepth 3 -type f -name '*.sh' -print
echo "PARRY_IMAGE_BUILD_OK"
