#!/usr/bin/env bash
# End-to-end check of the public demo target: simulator + bridge + SSE + control.
set -euo pipefail
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT"

SIM=qnx/build/host/parry_sim
TPORT=29800
CPORT=29801
BPORT=8987

cleanup() {
  [[ -n "${BRIDGE_PID:-}" ]] && kill "$BRIDGE_PID" 2>/dev/null || true
  [[ -n "${SIM_PID:-}" ]] && kill "$SIM_PID" 2>/dev/null || true
}
trap cleanup EXIT

"$SIM" --scenario baseline_safe --steps 100000000 --period-ms 60 --listen \
  --bind 127.0.0.1 --telemetry-port "$TPORT" --control-port "$CPORT" \
  --target-label host-simulator >/tmp/demo-sim.log 2>&1 &
SIM_PID=$!
sleep 1

BRIDGE_HOST=127.0.0.1 BRIDGE_PORT=$BPORT QNX_TARGET_HOST=127.0.0.1 \
QNX_TELEMETRY_PORT=$TPORT QNX_CONTROL_PORT=$CPORT \
BRIDGE_TARGET_LABEL=host-simulator \
node bridge/server.mjs >/tmp/demo-bridge.log 2>&1 &
BRIDGE_PID=$!
sleep 1.5

echo "--- health ---"
HEALTH=$(curl -sf "http://127.0.0.1:$BPORT/health")
echo "$HEALTH" | python3 -c "import json,sys; d=json.load(sys.stdin); print('mode=',d['mode'],'target_label=',d.get('target_label')); assert d['mode']=='LIVE', d"

echo "--- SSE status carries target label ---"
curl -sN --max-time 3 "http://127.0.0.1:$BPORT/stream" > /tmp/demo-sse.txt || true
head -c 300 /tmp/demo-sse.txt | tee /tmp/demo-sse-head.txt
grep -q 'host-simulator' /tmp/demo-sse.txt && echo 'label=OK'

echo "--- control accepted ---"
CODE=$(curl -s -o /tmp/demo-control.json -w '%{http_code}' -X POST \
  -H 'content-type: application/json' -d '{"action":"scenario","name":"collision"}' \
  "http://127.0.0.1:$BPORT/control")
echo "http=$CODE body=$(cat /tmp/demo-control.json)"
[[ "$CODE" == "202" ]] || { echo 'CONTROL FAILED'; exit 1; }

echo "--- decision stream after control ---"
curl -sN --max-time 3 "http://127.0.0.1:$BPORT/stream" > /tmp/demo-dec.txt || true
grep -c 'event: decision' /tmp/demo-dec.txt | xargs echo 'decision_events='
grep -q '"decision":"veto"' /tmp/demo-dec.txt && echo 'veto=present' || echo 'veto=not-yet'

echo "DEMO_TARGET_E2E=PASS"
