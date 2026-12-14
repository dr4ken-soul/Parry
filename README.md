# Parry

Parry is a device-class motion-safety guard for **QNX 8.0**. It sits between a robot controller and its actuator path, reads each three-joint command, predicts overshoot and collision risk with a small C model, and returns **pass**, **limit**, or **veto** with a reason and timing data.

The engineering argument is **why real-time, not just AI**: a learned guard is useful only when its decision path is inspectable and its timing is evaluated under load. The `100 µs` figure in the source is a **design budget**, not a measured guarantee or a safety certification.

## Verification status

- The web app, labelled replay, localhost bridge, native simulator, model trainer, and host benchmark are implemented.
- Host TCP telemetry and scenario control have been exercised through the full chain: simulator → bridge → Next.js API → SSE/control.
- **QNX SDP 8.0 is installed and the project is built and run on the real target.** A CI job installs the licensed SDP headlessly, builds every binary with `qcc` for `gcc_ntox86_64`, generates a QEMU x86_64 image and boots it, and the target reports its own `ClockCycles()` measurements. The run is reproduced by `.github/workflows/qnx-build.yml`; the measured results are in `bench/results-qnx.json` and `bench/results-qnx-sched.json`.
- The QNX target reports `QNX noname 8.0.0 ... x86pc x86_64`; the target binaries are ELF x86-64 images linked against the QNX loader.
- QNX OS 8.0 **does not support adaptive partitioning**. QNX SDP 8.0 uses **io-sock**, not io-pkt. This repository does not claim APS or io-pkt evidence on QNX 8.0; the scheduling evidence is `SCHED_SPORADIC` against a priority-1 `SCHED_RR` hog, measured on the target.
- Fixture values are synthetic and always labelled **REPLAY**. Host loopback results are never presented as QNX results, and the hosted site states plainly that its server target is not a QNX target.

## Architecture

```text
Controller → /dev/parry → guard policy → backend/plant
                         ├─ pass: original bytes
                         ├─ limit: exact clamped command
                         └─ veto: no forwarded command

Target or host publisher → TCP 9700 → Node bridge :8787 → SSE → Next.js console
Control POST → Next.js /api/control → bridge → TCP 9701 → local scenario/stress
```

### QNX and native source

- `qnx/parry/resmgr.c` — QNX-only resource manager using `resmgr_attach`, `io_write`, `devctl`, `slog2`, and optional `SCHED_SPORADIC`.
- `qnx/parry/guard.c` — portable pass/limit/veto policy with byte-identical raw passthrough and exact clamping.
- `qnx/model/model.c` — fixed-size C inference; no target ML runtime.
- `model/train.py` — deterministic offline NumPy trainer and C weight/vector exporter.
- `qnx/sim/` — three-DOF plant, scenarios, telemetry and stress runtime.
- `qnx/telemetry/` — JSONL framing, BSD-socket telemetry and control.
- `qnx/bench/latency.c` — raw-sample guard and scenario benchmark.
- `qnx/build/qnx-x86_64.mk` — qcc target build, including the devctl client.
- `scripts/qnx-target-image.sh` / `scripts/qnx-target-run.sh` — build the QEMU target image with the Parry binaries and boot it to capture the target's own measurements.

### Web and bridge

- `bridge/` — Node 20+ stdlib TCP/JSONL parser, localhost HTTP/SSE bridge and validated control forwarding.
- `app/api/stream` — proxies a live bridge or emits the separately bundled, dated REPLAY stream.
- `app/api/control` — validates control input and fails closed when the local target is unavailable.
- `app/console` — gate band, decision feed, evidence drawer/sheet, histogram, partitions and scenario controls.
- `app/benchmarks` — reads only `bench/results.json`; unmeasured targets stay pending.
- `app/docs` — build/run, `/dev/parry` API, integration, benchmarks and codelab links.
- `components/scene` — real Blender → GLB → React Three Fiber scene with scroll scrub and poster fallback.

A public deployment cannot reach a developer's `127.0.0.1` bridge. Hosted pages therefore demonstrate the UI with **REPLAY**, not a live QNX target.

## Demo video

https://youtu.be/KjAqP_Woa80 - 2 min 34 s, published for the QNX Global Hackathon.

The film shows the interception line, the device path, a live veto and an exact limit from the real
console, the QNX 8.0 target measurements and how they were produced, then the architecture and an
honest scope. Every on-screen number comes from `bench/results-qnx.json`. The live console in the
film is the **server target**, labelled `SERVER LIVE, not a QNX target` on screen; the QNX figures
are shown separately as target measurements.

## Try it online (public)

The deployed site is publicly reachable with **no login or password**:

- https://parry-xi.vercel.app — interactive landing and replay evidence
- https://parry-xi.vercel.app/console — decision console with an optional **server target**
- https://parry-xi.vercel.app/benchmarks and https://parry-xi.vercel.app/docs

On `/console`, switch on **Run the server target** and the guard runs on the server itself, so
any visitor can run `baseline_safe`, `joint_limit`, `collision` or `cpu_stress` and watch the
veto land in the feed with its evidence, without installing anything. The status strip names the
engine that is running — `host-simulator (native C guard)` when the compiled C simulator can
execute, otherwise `server-guard (TypeScript port of the native C guard)`. On the current Vercel
deployment the function runtime cannot execute the binary, so the port engine runs; it is
proven equivalent to the native C guard by `tests/guard-parity.test.ts`, which runs both over
the same frames in all four scenarios and requires identical verdicts, reasons, risk and applied
commands. Either way, a strip states plainly that this is **SERVER LIVE, not a QNX target**.

`GET /api/demo` reports which engine is live and returns real measured decisions; it is the
quickest way to confirm the hosted target is actually running the guard.

Scenario controls and CPU stress stay disabled in REPLAY because REPLAY is a fixture. To drive a
real QNX target, run the local checkout per the Quick Start below.

To self-host the same native target with the Node bridge:

```bash
docker build -f demo/Dockerfile -t parry-demo-target .
docker run -p 8787:8787 parry-demo-target
```

## Public live demo target (for judges)

There are two ways to give the public site a real, non-fixture target.

**1. Built in (no deployment needed).** The hosted app can run the guard itself. On `/console`,
switch on **Run the server target** and the console connects to a guard running on the server:
the compiled native `parry_sim` when the platform can execute it, otherwise the TypeScript port
that `tests/guard-parity.test.ts` proves identical. Visitors can run every scenario and toggle
CPU stress. The UI always names the engine and states that it is **not** a QNX target.

**2. Self-hosted single-simulator container.** `demo/Dockerfile` runs the real native
`parry_sim` beside the Node bridge on one port. Deploy it on any container host
(Fly.io/Render/Railway/a small VPS), then point the website at it:

```bash
BRIDGE_URL=https://your-demo-bridge.example.com
```

With that set, the public console switches from REPLAY to **LIVE** automatically: visitors get
real telemetry from the host simulator and working scenario/stress controls. The UI always labels
this target **`host-simulator`** and never calls it QNX. The bridge auto-falls back to labelled
REPLAY if the demo service is down, so the site stays honest either way.

The demo service is single-tenant by design: every visitor shares one simulator instance. For
judged evaluation that is acceptable because the simulator is stateless and deterministic; for a
public launch, run it behind your own rate limiting or replicate it per visitor.

Verify a deployment locally:

```bash
scripts/demo-target-check.sh   # LIVE mode, label, 202 control, veto decision
```

Prerequisites for host checks: Node.js 20+, npm, a C11 compiler, Make, and Python 3 with NumPy.

```bash
git clone https://github.com/dr4ken-soul/Parry.git
cd Parry
npm ci
cp .env.example .env
```

Run the web and native checks:

```bash
npm run typecheck
npm test
python3 -m unittest discover -s model/tests -p 'test_*.py'
npm run test:qnx-host
make -C qnx sanitize
npm run lint
npm run build
```

Train and export the model, then rerun the native tests:

```bash
npm run model:train
python3 -m unittest discover -s model/tests -p 'test_*.py'
make -C qnx test-host
```

Produce the actual native Linux baseline:

```bash
npm run bench:host
cat bench/results.json
```

The benchmark's `workload` field identifies `qnx/parry/guard.c+qnx/model/model.c`. It is not JavaScript arithmetic and it is not a QNX result.

## Measured results on QNX 8.0

The numbers below were produced **on the QNX target itself** — a QNX 8.0 x86_64 QEMU image
booted from the CI-built IFS, with the guard, model and simulator compiled by `qcc` and timed
with the QNX `ClockCycles()` counter. They are stored verbatim in `bench/results-qnx.json` and
`bench/results-qnx-sched.json`.

| Run | Target | Clock | Samples | p50 | p99 | p99.9 | Max |
|---|---|---|---|---|---|---|---|
| Guard latency | `qnx-8.0-qemu-x86_64` | `ClockCycles` | 10,000 | 9.8 µs | 17.2 µs | 66.1 µs | 1.53 ms |
| Guard latency, priority-1 CPU hog | `qnx-8.0-qemu-x86_64` | `ClockCycles` | 10,000 | 9.3 µs | 37.2 µs | 89.3 µs | 1.50 ms |

- The guard runs under `SCHED_SPORADIC` at priority 60 with a 100 µs execution budget and a
  1 ms replenishment period; the load generator runs at `SCHED_RR` priority 1, so it cannot
  preempt the guard. This is the QNX 8.0 scheduling story — **not** adaptive partitioning,
  which QNX OS 8.0 does not provide.
- The 100 µs figure is a **design budget**. On the target, 99.9% of guard decisions completed
  in 66.1 µs without load, and the worst single sample was 1.53 ms — a real outlier, reported
  rather than hidden.
- The four scenarios ran on the target with the expected outcomes: `baseline_safe` 200 pass,
  `joint_limit` 180 pass / 20 limit, `collision` 180 pass / 20 veto, `cpu_stress` 200 pass
  with stress active.
- The native simulator running on the target produced the collision veto followed by passes,
  with the same risk values as the host build.
- The device path works on the target: the resource manager attaches `/dev/parry` (a QNX
  character device), applies `SCHED_SPORADIC` at priority 60, and the devctl client reports
  `raw passthrough, safe pass, exact limit, veto, stats: PASS`. The raw target console is captured
  by the CI run and uploaded as a workflow artefact (`qnx/build/qemu-target/console.log`); the
  committed measurements are in `bench/results-qnx.json`.

Host numbers live in `bench/results.json` and use `CLOCK_MONOTONIC`; they are a Linux
baseline and are never presented as QNX results.

## Run the web app and bridge

```bash
# Terminal 1
npm run bridge

# Terminal 2
npm run dev
```

Open `http://localhost:3000/console`. Without a target, the expected state is **REPLAY**, with `fixture_only: true` and `run_date=2026-12-09`.

Inspect the bridge directly:

```bash
curl --fail --silent http://127.0.0.1:8787/health
curl --no-buffer --max-time 3 http://127.0.0.1:8787/stream
```

The standalone bridge reads `BRIDGE_HOST`, `BRIDGE_PORT`, `QNX_TARGET_HOST`, `QNX_TELEMETRY_PORT`, and `QNX_CONTROL_PORT`. `PARRY_BRIDGE_PORT` remains supported as an alias. `BRIDGE_URL` tells the Next.js routes where to proxy.

## Run a host loopback target

This verifies the real transport path without claiming a QNX boot:

```bash
make -C qnx all
./qnx/build/host/parry_sim \
  --listen --bind 127.0.0.1 --steps 10000 --period-ms 5
```

With the bridge and web app running, live decisions use `fixture_only: false`. Scenario and stress controls return `202` only when the target accepts them. This is **host loopback evidence**, not QNX evidence.

## QNX build in CI (GitHub Actions)

`.github/workflows/qnx-build.yml` performs the QNX build and the QNX run on a GitHub runner: it
downloads the QNX Software Center installer, verifies it against the MD5 QNX publishes on the
download page, activates the licence, mirrors the package metadata, installs QNX SDP 8.0, builds
Parry with `qcc`, generates a QEMU x86_64 image containing the Parry binaries, boots it and
captures the measurements the target prints. It needs two repository secrets — `MYQNX_USER` and
`MYQNX_PASSWORD` — and runs on demand from the Actions tab.

This is not a substitute for the real target: the artefacts it produces are the QNX binaries, the
qcc build log, the booted QNX console output and the target's own measurements, which are
exactly the evidence a submission needs. Every command is in the repository, so the build is
reproducible by anyone with the same licence.

## QNX target build

For the official unattended Linux installation, create and deploy a free non-commercial myQNX licence, then set `MYQNX_USER`, `MYQNX_PASSWORD`, `QNX_QSC_INSTALLER_URL`, and `QNX_QSC_SHA256` in ignored `.env`. `npm run qnx:setup` logs in without verbose credential output, verifies the installer checksum, installs SDP 8.0, sources its environment and runs the qcc build. Running the installer accepts QNX's EULA; review it first. These four values are still blank in this workspace, so the script currently stops with a named prerequisite error.

Alternatively, install and license QNX SDP 8.0 through QNX Software Center, prepare an x86_64 QEMU image, then source the SDP environment:

```bash
export QNX_SDP_ROOT="$HOME/qnx800"
export QNX_QEMU_IMAGE=/absolute/path/to/qnx-x86_64-image
. "$QNX_SDP_ROOT/qnxsdp-env.sh"
command -v qcc
make -C qnx qnx
```

The target build produces the resource manager, simulator, latency harness, APS stress source, and devctl client under `qnx/build/qnx-x86_64/`. If `qcc` or `QNX_TARGET` is absent, the build stops with a named prerequisite error.

Use QNX's Quick Start Target Image flow to prove a minimal QNX boot before running Parry. QNX SDP 8.0 networking uses `io-sock`; configure the image using its documented io-sock flow.

The complete tutorial is in [`codelab/README.md`](codelab/README.md), including the golden devctl test and backend-byte capture.

## Verification record

The current source has been checked with:

- **25 Vitest tests** across contracts, stream state, bridge, benchmark statistics, and contrast.
- **57 native C tests** across guard, model, simulation, JSONL, control, timing, and networking.
- **3 Python model tests**.
- **25 Playwright checks** across replay, live keyboard control, direct routes, evidence deep-links, filtering, pointer affordances, 360px overflow, the mobile evidence sheet, scenario start/stop, stress toggles, and runtime errors.
- Next.js production typecheck and build.
- Actual host loopback telemetry and `202` scenario/stress control through both the bridge and Next.js.
- A native C guard/model benchmark with 10,000 guard samples and all four scenarios.
- A separate 10,000-sample scheduling stress run at `artifacts/sched-stress-host.json`; it uses best-effort Linux scheduling and a `nice 19` hog, explicitly not QNX or APS evidence.
- A full Blender rebuild (2m39s) and `npm run scene:audit`: 31 meshes, 3 lights, 3 labels, one orthographic camera, Cycles 1920×1080 at 128 samples.
- A demo recording script at `scripts/record-demo.mjs` and reproduction steps in [`DEMO.md`](DEMO.md). The finished film is published on YouTube (https://youtu.be/KjAqP_Woa80, 2:34) and is deliberately not committed to the repository.

The real 3D assets are also present:

- `assets/a5-machine-line.glb` — 31 meshes and 6 materials, exported from Blender.
- `assets/a6-machine-line-poster.jpg` — 1920×1080 Cycles render.
- `blender/machine-line.blend` — editable source.
- `assets/a7-social-card-1200x630.jpg` — derived social card.

No QNX target result is implied by this list. Run `make -C qnx qnx` and the codelab's target procedure after installing SDP 8.0.

## QNX evidence and compatibility

| Mechanism | Source / status |
| --- | --- |
| Resource manager | `resmgr_attach()` in `qnx/parry/resmgr.c`; built with qcc and verified on the QNX target |
| I/O and devctl | `iofunc_func_init()`, `io_write`, `PARRY_DEVCTL_GUARD`, `PARRY_DEVCTL_GET_STATS` |
| Message passing | QNX resmgr dispatch path; no invented hand-written MsgSend/MsgReceive claim |
| Timing | `ClockCycles()` on QNX; `clock_gettime(CLOCK_MONOTONIC)` on Linux |
| Scheduling | Optional `SCHED_SPORADIC` in the resource manager; `parry_sched_stress` provides the QNX 8.0 sporadic/priority stress benchmark, run on the target (`bench/results-qnx-sched.json`) |
| Adaptive partitioning | **Unsupported by QNX OS 8.0; no APS evidence claimed** |
| Logging | `slog2_register()` and decision logging in the target resource manager |
| Networking | BSD sockets for SDP 8.0's **io-sock** stack; no io-pkt claim |
| Toolchain/target | qcc and QEMU x86_64 build files; the actual build and boot run in CI with the licensed SDP (`.github/workflows/qnx-build.yml`) |

Primary references:

- [`resmgr_attach()`](https://www.qnx.com/developers/docs/8.0/com.qnx.doc.neutrino.lib_ref/topic/r/resmgr_attach.html)
- [Resource-manager devctl handler](https://www.qnx.com/developers/docs/8.0/com.qnx.doc.neutrino.getting_started/topic/s1_resmgr_devctl_simple.html)
- [`ClockCycles()`](https://www.qnx.com/developers/docs/8.0/com.qnx.doc.neutrino.lib_ref/topic/c/clockcycles.html)
- [Scheduling policies](https://www.qnx.com/developers/docs/8.0/com.qnx.doc.neutrino.prog/topic/overview_SCHEDS.html)
- [QNX 8.0 APS support note](https://www.qnx.com/developers/docs/8.0/com.qnx.doc.ide.userguide/topic/target_navigator.html)
- [`slog2_register()`](https://www.qnx.com/developers/docs/8.0/com.qnx.doc.neutrino.lib_ref/topic/s/slog2_register.html)
- [SDP 8.0 io-sock overview](https://www.qnx.com/developers/docs/8.0/com.qnx.doc.neutrino.io_sock/topic/overview.html)

## Assets and provenance

The user-supplied A1–A4 imagery and Parry brand files live in `assets/` with the canonical names from `FRONTEND_SPEC.md`. They are atmosphere, illustration, or brand assets—not product proof. The product does not regenerate or substitute them.

`media/` holds 16:9 screenshots of the live site and the project used for the submission gallery, indexed in `media/INDEX.md`.

A5/A6 are original Blender outputs authored for this project. A7 is a derived social card. Favicon files are simple resizes of the supplied mark. Third-party packages, fonts, QNX SDP, QEMU, and user-supplied imagery retain their own terms.

## Submission notes

- Intended category: **Robotics & Medical** — "real-time applications where timing, safety, or
  reliability is critical" — which is what Parry is; see `SUBMISSION.md` for the rationale and
  the form text.
- Required codelab: [`codelab/README.md`](codelab/README.md), titled **Build a device-class safety guard on QNX 8.0**.
- Demo video: https://youtu.be/KjAqP_Woa80 (2:34, public). Production notes in [`DEMO.md`](DEMO.md); the recorder script and verification steps are kept so the film can be reproduced.
- The qcc build, the QNX boot, the devctl run, the target telemetry and the latency artefacts are captured by the licensed-SDP CI run; the measurements are committed in `bench/`.
- Do not claim adaptive partitioning or io-pkt on QNX 8.0.
- A replay veto is a UI demonstration, not a live safety demonstration. Do not use fixture latency as a QNX histogram.
- Keep the MIT licence visible and use no copyrighted music in the demo.

## License

Project source and original documentation are provided under the [MIT License](LICENSE). Third-party dependencies, external tools, and user-supplied assets remain subject to their own terms.
