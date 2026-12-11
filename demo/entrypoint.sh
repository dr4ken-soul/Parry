#!/usr/bin/env bash
set -euo pipefail

/app/qnx/build/host/parry_sim \
  --scenario baseline_safe --steps 100000000 --period-ms 60 \
  --listen --bind 127.0.0.1 \
  --telemetry-port 9700 --control-port 9701 \
  --target-label host-simulator &
SIM_PID=$!

cleanup() { kill "$SIM_PID" 2>/dev/null || true; }
trap cleanup EXIT INT TERM

# Wait until the simulator accepts control connections.
for _ in $(seq 1 100); do
  if (exec 3<>/dev/tcp/127.0.0.1/9701) 2>/dev/null; then exec 3<&- 3>&-; break; fi
  sleep 0.1
done

exec node /app/bridge/server.mjs
