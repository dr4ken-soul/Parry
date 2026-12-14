# Build a device-class safety guard on QNX 8.0

This codelab builds Parry from source: a three-joint command guard with a QNX resource-manager front end, a small C model, a deterministic simulator, TCP telemetry, a Node SSE bridge, and a browser console.

**Read this compatibility note first.** QNX OS 8.0 does not support adaptive partitioning. QNX SDP 8.0's network manager is `io-sock`, not the earlier `io-pkt` stack. This guide does not pretend otherwise. The repository contains APS source for inspection and earlier-version work, but **APS configuration and APS measurements are not QNX 8.0 deliverables**. Use the supported `SCHED_SPORADIC` path where a scheduled guard is required. Any submission must describe this limitation accurately.

No runtime API keys are used. QNX SDP 8.0 itself requires a myQNX account, the appropriate licence, and QNX Software Center. Do not invent or commit credentials.

## What you will build

```text
Controller → /dev/parry → guard policy → backend/plant
                         ├─ pass: original bytes
                         ├─ limit: exact clamped command
                         └─ veto: no forwarded command
Target or host publisher → TCP 9700 → Node bridge :8787 → SSE → Next.js console
Control POST → Next.js → bridge → TCP 9701 → scenario/stress control
```

The resource manager is in `qnx/parry/resmgr.c`. The portable policy is in `qnx/parry/guard.c`. The fixed 12→8→4 model is in `qnx/model/model.c`, with weights exported by `model/train.py`.

## 1. Install the tools

Install these host prerequisites:

- QNX SDP 8.0 and its x86_64 QEMU target support
- QEMU x86_64
- Node.js 20 or later and npm
- A C11 compiler and Make for host-only checks
- Python 3.10+ with NumPy for the offline trainer
- Blender for the optional 3D asset rebuild

Start QNX Software Center, sign in with your licensed myQNX account, and install SDP 8.0. For an unattended Linux installation, the repository also provides `scripts/qnx-setup.sh`. It requires `MYQNX_USER`, `MYQNX_PASSWORD`, `QNX_QSC_INSTALLER_URL`, and `QNX_QSC_SHA256` in ignored `.env`; it verifies the installer checksum before executing it and then builds Parry with qcc. Running it accepts the QNX installer EULA, so read that licence first.

```bash
npm run qnx:setup
```

Confirm the installation before building Parry:

```bash
export QNX_SDP_ROOT="$HOME/qnx800"
. "$QNX_SDP_ROOT/qnxsdp-env.sh"
command -v qcc
qcc -V
qemu-system-x86_64 --version
```

If `qcc` is absent, stop the QNX target steps and complete the installation. The repository's target Makefile deliberately fails closed in that state.

## 2. Get the source and verify the host baseline

```bash
git clone https://github.com/dr4ken-soul/Parry.git
cd Parry
npm ci
cp .env.example .env
```

Set `QNX_SDP_ROOT` and `QNX_QEMU_IMAGE` in `.env` only after those paths exist. Do not commit `.env`.

Run the host contract, bridge, benchmark-statistics, reducer, and contrast tests:

```bash
npm test
python3 -m unittest discover -s model/tests -p 'test_*.py'
npm run typecheck
```

Build and run the portable C tests:

```bash
make -C qnx test-host
```

The tests exercise:

- byte-identical raw passthrough
- safe pass, exact limit, and veto behavior
- non-finite input rejection
- fixed-size model inference and invalid model inputs
- the four simulation scenarios
- JSONL framing and malformed-line handling
- control validation
- nearest-rank latency statistics
- loopback networking

These are host results. They are not QNX measurements.

## 3. Train and export the model

The trainer creates deterministic safe/unsafe examples from the simulator's dynamics, trains a small NumPy network offline, and writes C weights and test vectors.

```bash
npm run model:train
python3 -m unittest discover -s model/tests -p 'test_*.py'
make -C qnx test-host
```

Inspect the outputs:

```bash
ls -l model/training.json qnx/model/weights.h qnx/model/test_vectors.h
cat model/training.json
```

`final_mse` is training loss. It is not a latency measurement, a formal worst-case execution-time proof, or safety certification. The target uses only a fixed-size C forward pass; no Python or heavyweight ML runtime is needed on QNX.

## 4. Understand the guard contract

The key input type is `parry_command_frame` in `qnx/include/parry/guard.h`. It carries three joint positions, velocities, commanded setpoints, payload, obstacle distance, and timestep.

The decision type contains:

- `decision`: `PARRY_PASS`, `PARRY_LIMIT`, or `PARRY_VETO`
- `reason`: joint limit, velocity, collision, workspace, or payload
- `predicted`: per-joint overshoot and collision score
- `applied`: the exact clamped command for a limit
- `latency_ns`: the measured guard interval
- `partition`: design-budget and observed CPU fields when available

`parry_guard_transfer()` preserves arbitrary raw bytes. A veto forwards zero bytes. A limit forwards the clamped frame, not the original excessive command.

Run the native benchmark to produce a real Linux baseline:

```bash
npm run bench:host
cat bench/results.json
```

The `workload` field must identify `qnx/parry/guard.c+qnx/model/model.c`. Never relabel this host result as QNX.

## 5. Build the QNX target

Source the SDP environment and invoke the target build:

```bash
. "$QNX_SDP_ROOT/qnxsdp-env.sh"
make -C qnx qnx
```

The qcc makefile builds:

```text
qnx/build/qnx-x86_64/parry_resmgr
qnx/build/qnx-x86_64/parry_sim
qnx/build/qnx-x86_64/parry_latency
qnx/build/qnx-x86_64/parry_aps_stress
qnx/build/qnx-x86_64/parry_sched_stress
qnx/build/qnx-x86_64/parry_qnx_devctl_test
```

`parry_aps_stress` is not a supported QNX 8.0 demonstration; do not use it to claim APS support on that version.

Copy the required binaries to the target using the method appropriate for your QNX image, such as a shared data partition or `scp`. Record the exact image, target IP, and copy commands used for your run.

## 6. Boot and verify a QNX QEMU target

Use QNX's Quick Start Target Image flow or build an image with `mkqnximage`. First prove a minimal boot independently of Parry:

```bash
. "$QNX_SDP_ROOT/qnxsdp-env.sh"
# From the directory containing your generated QNX image:
mkqnximage --run
```

Log in and confirm `uname` reports QNX. For a custom headless launch, forward telemetry and control to the host. Adapt the drive format and machine options to the actual image; do not substitute a Linux VM and call it QNX:

```bash
qemu-system-x86_64 \
  -m 1024 -nographic \
  -drive file="$QNX_QEMU_IMAGE",format=raw \
  -netdev user,id=n1,hostfwd=tcp::9700-:9700,hostfwd=tcp::9701-:9701 \
  -device e1000,netdev=n1
```

QNX SDP 8.0 uses `io-sock`. Configure the target interface using the image's documented io-sock flow. The C code uses BSD sockets and does not depend on io-pkt-specific APIs.

## 7. Exercise the resource manager

The server uses `resmgr_attach()` for `/dev/parry`, `iofunc_func_init()`, an `io_write` handler, and a `devctl` handler. It uses `slog2` for decision logging and optionally configures `SCHED_SPORADIC`.

For the golden message-path test, use a regular capture file as the backend. This verifies exactly which bytes the guard forwards; it is not an actuator simulation.

On the QNX target:

```bash
touch /tmp/parry-backend
qnx/build/qnx-x86_64/parry_resmgr \
  --backend /tmp/parry-backend --sporadic
```

In another target shell:

```bash
qnx/build/qnx-x86_64/parry_qnx_devctl_test /tmp/parry-backend
```

The client checks raw passthrough, a safe pass, an exact joint clamp, a collision veto, statistics, and the captured backend bytes. The two command constants are defined in `qnx/include/parry/devctl.h`:

- `PARRY_DEVCTL_GUARD`
- `PARRY_DEVCTL_GET_STATS`

For a real actuator integration, replace the capture file with the actuator's device node and keep the controller's command format unchanged.

## 8. Run the simulator and telemetry bridge

The simulator publishes JSONL decisions on TCP 9700 and accepts validated control on TCP 9701:

```bash
qnx/build/qnx-x86_64/parry_sim \
  --scenario collision --steps 10000 --period-ms 5 \
  --listen --bind 0.0.0.0
```

On the host, create `.env` from `.env.example` and set the target address. For QEMU host forwarding, the defaults are `127.0.0.1:9700` and `127.0.0.1:9701`.

```bash
npm run bridge
curl --fail --silent http://127.0.0.1:8787/health
curl --no-buffer --max-time 3 http://127.0.0.1:8787/stream
```

A healthy target reports `targetConnected: true` and live SSE with `fixture_only: false`. Without a target, the bridge reports `REPLAY`, `fixture_only: true`, and the fixture date.

Start the web app in another host shell:

```bash
BRIDGE_URL=http://127.0.0.1:8787 npm run dev
```

Open `http://localhost:3000/console`. The UI distinguishes live telemetry from replay. Scenario controls are enabled only for a live target.

## 9. Exercise scenarios and control

Run each supported scenario and inspect the decision feed:

```bash
curl -X POST http://127.0.0.1:8787/control \
  -H 'content-type: application/json' \
  --data '{"action":"scenario","name":"baseline_safe"}'

curl -X POST http://127.0.0.1:8787/control \
  -H 'content-type: application/json' \
  --data '{"action":"scenario","name":"joint_limit"}'

curl -X POST http://127.0.0.1:8787/control \
  -H 'content-type: application/json' \
  --data '{"action":"scenario","name":"collision"}'
```

Toggle the host/target stress worker:

```bash
curl -X POST http://127.0.0.1:8787/control \
  -H 'content-type: application/json' \
  --data '{"action":"stress","on":true}'

curl -X POST http://127.0.0.1:8787/control \
  -H 'content-type: application/json' \
  --data '{"action":"stress","on":false}'
```

Malformed actions return `400`. An unavailable target returns `503 control_unavailable`; the UI must not turn that into a successful scenario.

## 10. Measure QNX latency

On the QNX target, run the same native guard/model benchmark used for the host baseline:

```bash
qnx/build/qnx-x86_64/parry_latency \
  --samples 10000 --scenario-steps 200 \
  --output /tmp/qnx-results.json
```

On QNX, `parry_clock_cycles()` uses `ClockCycles()` and `SYSPAGE_ENTRY(qtime)->cycles_per_sec`. On Linux it uses `CLOCK_MONOTONIC`. Read `latency_clock`, `target`, `samples`, and all raw scenario fields before drawing a conclusion.

Copy the QNX result into the comparison artifact deliberately. Do not merge host and target values without preserving their separate labels. A single maximum observation is not a formal WCET proof.

## 11. Reproduce the stress evidence honestly

The `cpu_stress` scenario starts a compute hog and records guard samples. QNX 8.0 does not support APS, so the supported target argument is the sporadic/priority configuration, not an APS budget claim.

Run the dedicated QNX 8.0 scheduling benchmark on the target:

```bash
qnx/build/qnx-x86_64/parry_sched_stress \
  --samples 10000 --output /tmp/qnx-sched-stress.json
```

It configures the guard with `SCHED_SPORADIC` (priority 60, a 100 µs initial budget inside a 1 ms period, and low priority 20) and the hog with `SCHED_RR` priority 1. Its JSON uses `strategy: "priority-scheduling-not-aps"`, records the actual scheduler policy and budget fields, and contains no APS partition usage. If QNX rejects either scheduler configuration, the benchmark exits with status 2 and writes no measurement.

The portable host build exercises the same measurement and child-process control flow using best-effort host scheduling and a `nice 19` hog when real-time priority is unavailable:

```bash
npm run bench:sched
cat artifacts/sched-stress-host.json
```

The host artifact says `host-best-effort`; it is not a QNX timing guarantee. Use `parry_resmgr --sporadic` for the resource-manager path as well, and record any scheduling failure. Do not run `parry_aps_stress` on QNX 8.0 and describe its output as an APS result.

If your project strictly requires APS evidence, use an earlier QNX OS version that supports APS and rewrite the target test for that version. That is a scope decision, not a workaround this codelab can silently make.

## 12. Build and run on the QNX target

The repository builds and runs on QNX 8.0 itself. `.github/workflows/qnx-build.yml` installs
the licensed SDP headlessly, compiles Parry with `qcc` for `gcc_ntox86_64`, packs the binaries
into a QEMU x86_64 image, boots it and captures what the target prints:

```bash
# Locally, with SDP 8.0 installed and licensed
. "$QNX_SDP_ROOT/qnxsdp-env.sh"
make -C qnx qnx
bash scripts/qnx-target-image.sh
bash scripts/qnx-target-run.sh
```

The booted target reports `QNX noname 8.0.0 ... x86pc x86_64` and its own `ClockCycles()`
measurements, which are stored in `bench/results-qnx.json` and `bench/results-qnx-sched.json`:

- guard latency over 10,000 samples: p50 9.8 µs, p99 17.2 µs, p99.9 66.1 µs, max 1.53 ms;
- the same guard under `SCHED_SPORADIC` priority 60 against an `SCHED_RR` priority-1 hog:
  p50 9.3 µs, p99 37.2 µs, p99.9 89.3 µs, max 1.50 ms;
- all four scenarios produced the expected verdicts on the target;
- the devctl client exercises `/dev/parry` on the target and reports
  `raw passthrough, safe pass, exact limit, veto, stats: PASS` — the raw passthrough bytes,
  the exact clamp, the veto that forwards nothing, and the statistics counters;
- the raw console output of that target run is uploaded as a CI workflow artefact
  (`qnx/build/qemu-target/console.log`), and the committed measurements are in
  `bench/results-qnx.json`.

Two defects only the real toolchain could reveal are fixed in this repository: the target
build used `-std=c11`, which hides QNX's POSIX and extension declarations, and the
resource-manager handlers used a pre-8.0 `iofunc_ocb_t` signature.

## 13. Verify the complete host/web gate

From the repository root:

```bash
npm run typecheck
npm test
python3 -m unittest discover -s model/tests -p 'test_*.py'
npm run test:qnx-host
npm run lint
npm run build
PLAYWRIGHT_BROWSERS_PATH="$PWD/.playwright-browsers" npm run test:browser
```

The browser suite checks labelled replay, decision deep-links, evidence open/close, filtering, disabled replay controls, pointer affordances, direct routes, 360px overflow, the mobile evidence sheet, and browser runtime errors. The 3D scene is authored in Blender and exported to GLB; the poster is only a loading/WebGL-failure fallback.

Two extra suites prove the claims that matter most:

- `tests/guard-parity.test.ts` runs the compiled native C guard and the TypeScript port
  (`lib/native-guard.ts`) over the same frames in all four scenarios and requires identical
  verdicts, reasons, risk and applied commands. This is what makes the hosted server target
  trustworthy: the public site can run the port and still be the same guard.
- `tests/server-live.test.ts` starts the production server and requires the live stream to emit
  real decisions and a truthful engine label.

To rebuild the real scene:

```bash
npm run scene:build
npm run scene:audit
python3 scripts/build_social.py
```

## 14. Run it publicly (server target)

The deployed site can run the guard itself so that any visitor — including a judge who has
installed nothing — can run scenarios and the CPU-stress control:

1. Open `/console` on the hosted deployment.
2. Switch on **Run the server target**.
3. Run `collision` or `joint_limit` and watch the veto land in the feed with its evidence.
4. Toggle **CPU stress** to start a real background CPU load on the server.

The status strip names the engine that is running, and a strip states plainly that this is
SERVER LIVE and not a QNX target. `GET /api/demo` reports the active engine and returns one
real decision.

To run the same thing yourself on a Linux host with the native C simulator and the Node
bridge:

```bash
docker build -f demo/Dockerfile -t parry-demo-target .
docker run -p 8787:8787 parry-demo-target
```

The QNX target path is unchanged: install SDP 8.0, boot the QEMU image, run the bridge against
it, and the console switches to the local target automatically.

## Completion checklist

This is the reader's checklist, so it is left unticked in the tutorial. The build in this
repository satisfies every line: the native C tests, the browser suites and the QNX 8.0 target
run back each item, and `bench/results-qnx.json` holds the target's own measurements.

- [ ] Raw passthrough is byte-identical.
- [ ] Safe commands pass, limits are exact, and vetoes forward nothing.
- [ ] Non-finite inputs veto.
- [ ] Every decision has a reason and measured latency.
- [ ] Replay is always labelled; host loopback is never called QNX.
- [ ] QNX target and host results remain separately labelled.
- [ ] No QNX 8.0 APS or io-pkt claim is made.
- [ ] The four routes direct-link and the keyboard/mobile console flows work.
- [ ] The real Blender scene and fallback poster are present.
- [ ] No credential or `.env` file is committed.
- [ ] Any unrun target step is reported as pending, never as a measured success.
