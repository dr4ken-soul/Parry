#!/usr/bin/env bash
# Public live-demo server entrypoint: starts the native host simulator,
# then the Node bridge. Designed for a container/cloud host.
set -euo pipefail
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT"

# Build the native simulator if it is not already present.
if [[ ! -x qnx/build/host/parry_sim ]]; then
  make -C qnx all
fi

SIM_ARGS=(--listen --bind 0.0.0.0 --steps 1000000 --period-ms 50)
if [[ -n "${PARRY_SIM_SCENARIO:-}" ]]; then
  SIM_ARGS+=(--scenario "$PARRY_SIM_SCENARIO")
fi
qnx/build/host/parry_sim "${SIM_ARGS[@]}" &
SIM_PID=$!
trap 'kill "$SIM_PID" 2>/dev/null || true' EXIT INT TERM

# Give the simulator a moment to open its TCP ports.
for _ in $(seq 1 50); do
  if (exec 3<>/dev/tcp/127.0.0.1/9700) 2>/dev/null; then exec 3<&-; break; fi
  sleep 0.1
done

export BRIDGE_HOST="${BRIDGE_HOST:-0.0.0.0}"
export BRIDGE_PORT="${BRIDGE_PORT:-8787}"
export QNX_TARGET_HOST="${QNX_TARGET_HOST:-127.0.0.1}"
exec node bridge/server.mjs
