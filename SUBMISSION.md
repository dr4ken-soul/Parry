# Parry — Devpost submission (QNX Global Hackathon)

Submission deadline: **15 December 2026, 2:00 PM EST** — https://qnx.devpost.com/

## Category

**Robotics & Medical** — *"real-time applications where timing, safety, or reliability is critical."*

Parry is a motion-safety guard for a robot arm: it sits in the message path at `/dev/parry`,
reads every three-joint command, predicts overshoot and collision risk with a small learned
forward-dynamics model, and returns **pass**, **limit** (exact clamp) or **veto** (nothing
forwarded) — each with a reason code and a measured latency. Its category fit is the point:
the entire value proposition is that a learned guard is only safe if its decision path is
inspectable and its timing is bounded under load. That is a real-time problem, not an AI
problem.

> **If you instead file under Low-level Software** ("board support components or device drivers
> built with the QNX Driver Development Kit"), use the same description but lead with the
> resource-manager architecture instead of the safety argument — see the alternate paragraph at
> the end. Parry is a QNX resource manager (`resmgr_attach`, `iofunc`, `devctl`, `slog2`) that
> attaches a device path and intercepts every write, which is the QNX driver architecture; it is
> built with the QNX SDP 8.0 toolchain rather than a DDK-generated driver, and the submission
> should say so plainly rather than imply otherwise.

## Title and tagline

**Parry — every command gets one last look.**
*A learned motion-safety guard for QNX 8.0, with its timing measured on the target.*

## Text description (paste into the form)

Parry is a device-class motion-safety guard for QNX 8.0. It sits between a robot controller
and its actuator path at `/dev/parry` and inspects every three-joint command before it can
reach the machine.

A small learned forward-dynamics model — a fixed 12→8→4 MLP trained offline in NumPy and
exported to plain C — predicts the physical outcome of a command: overshoot per joint and
collision risk against the workspace and obstacles. The guard then makes one of three
decisions and always explains itself:

- **pass** — the original bytes are forwarded unchanged, byte for byte;
- **limit** — the command is reshaped to the exact safe value, and the exact applied vector is reported;
- **veto** — nothing is forwarded at all, and the reason code says why (`joint_limit`, `velocity`, `collision`, `workspace`, `payload`).

Non-finite or malformed commands fail closed. The policy is a portable C component with no
ML runtime on the target.

**Why QNX, and why not just AI.** A learned guard is only trustworthy if its decision path is
inspectable and its timing is bounded under load. Parry measures the latency of every
decision on the target with QNX's `ClockCycles()`, and runs the guard under
`SCHED_SPORADIC` at priority 60 so that a low-priority CPU load physically cannot preempt
the safety path. On a booted QNX 8.0 x86_64 image, 10,000 guard decisions measured
**p50 9.8 µs, p99 17.2 µs, p99.9 66.1 µs** against a 100 µs design budget — and against a
priority-1 `SCHED_RR` load generator, **p99 37.2 µs, p99.9 89.3 µs**. Those are the target's
own numbers, produced by the same C harness that runs on the host, from an actual QNX 8.0
kernel.

**Evidence of QNX use, verifiable in the repository:**

| What | Where |
|---|---|
| Resource manager: `resmgr_attach`, `iofunc` I/O, `devctl` control ABI | `qnx/parry/resmgr.c` |
| Device path `/dev/parry`, character device, passthrough / limit / veto / stats | verified on target: `raw passthrough, safe pass, exact limit, veto, stats: PASS` |
| Real-time services: `SCHED_SPORADIC` at priority 60, `ClockCycles()` timing | `qnx/parry/timing.c`, `qnx/bench/sched_stress.c` |
| System logging via `slog2` | `qnx/parry/resmgr.c` |
| io-sock BSD sockets for telemetry and control | `qnx/telemetry/network.c` |
| qcc cross-build for `gcc_ntox86_64`; QEMU image build and boot | `qnx/build/qnx-x86_64.mk`, `scripts/qnx-target-image.sh`, `scripts/qnx-target-run.sh` |
| Reproducible CI: headless licensed SDP install, qcc build, image boot, target measurements | `.github/workflows/qnx-build.yml` |

**The whole build is reproducible.** One workflow installs the licensed QNX SDP 8.0
headlessly, verifies QNX's published installer checksum, activates the licence, builds every
binary with `qcc`, generates a QEMU x86_64 image containing the Parry binaries, boots it and
captures the measurements the target prints. The committed measurements are in
`bench/results-qnx.json` and `bench/results-qnx-sched.json`; the raw target console is uploaded as
a CI workflow artefact (`qnx/build/qemu-target/console.log`).

**The product around it.** A Node bridge relays the target's JSONL telemetry over SSE to a
Next.js console: live decision feed, evidence drawer with per-decision latency and the exact
applied vector, latency histogram, partition/scheduling panel and a scenario runner
(`baseline_safe`, `joint_limit`, `collision`, `cpu_stress`). The landing page is a real
Blender→glTF→React Three Fiber machine-line journey. A public deployment lets any visitor
drive the guard itself — either the compiled native simulator or a TypeScript port that a
test proves decision-for-decision identical to the native C guard — with the running engine
always named and never presented as QNX.

## Build and run instructions

- **QNX version:** QNX SDP 8.0 (headless install verified: installer checksum checked against
  the MD5 QNX publishes on its download page; licence activated with `qnxsoftwarecenter_clt`)
- **Target:** QNX 8.0 x86_64 QEMU image, built by `mkqnximage` and booted by the CI workflow
  (TCG emulation — no KVM on the runner)
- **Toolchain:** `qcc` from the installed SDP, variant `gcc_ntox86_64`

```bash
# Host checks
npm ci && npm run verify

# QNX target build and run (requires an installed, licensed SDP 8.0)
. "$QNX_SDP_ROOT/qnxsdp-env.sh"
make -C qnx qnx
bash scripts/qnx-target-image.sh     # build the QEMU image with the Parry binaries
bash scripts/qnx-target-run.sh       # boot it and capture the target's measurements

# Or run it all in CI with the licensed SDP
# https://github.com/dr4ken-soul/Parry/actions/workflows/qnx-build.yml
```

## Links

- **Repository (public):** https://github.com/dr4ken-soul/Parry
- **Live demo:** https://parry-xi.vercel.app — `/console` runs live scenarios; `/benchmarks`
  publishes the measured QNX and host results with their clock and source
- **Codelab (Best Codelab/Tutorial entry):** https://github.com/dr4ken-soul/Parry/blob/main/codelab/README.md
- **Demo video:** https://youtu.be/KjAqP_Woa80 (public, 2 min 34 s, under the 3-minute limit)

## Prize entries to tick

- **Category:** Robotics & Medical
- **Best Codelab/Tutorial ($3,500)** — the codelab teaches building a device-class safety
  guard on QNX 8.0 from source, including the resource manager, the devctl client, the timing
  harness and the scheduling stress run
- **Best Use of QNX-Specific Technologies ($3,500)** — a resource manager (`resmgr_attach` +
  `iofunc` + `devctl`), microkernel message passing, `SCHED_SPORADIC` real-time scheduling,
  `ClockCycles()` measurement, `slog2` logging, io-sock BSD sockets and a custom-built QEMU
  target image

## Alternate first paragraph (if filing under Low-level Software)

Parry is a QNX 8.0 resource manager that attaches a device path, `/dev/parry`, and enforces a
safety policy on every write that passes through it: a small learned forward-dynamics model
predicts overshoot and collision risk, and the driver returns the original bytes unchanged
(pass), an exactly clamped command (limit), or forwards nothing at all (veto), each with a
reason code. It is built with the QNX SDP 8.0 toolchain (`qcc`, variant `gcc_ntox86_64`)
using the standard resource-manager framework — `resmgr_attach`, `iofunc` for the I/O path,
`devctl` for the control ABI, `slog2` for logging — with `SCHED_SPORADIC` scheduling and
`ClockCycles()`-based latency measurement proving the safety path cannot be starved and
stays inside its budget. On a booted QNX 8.0 x86_64 image the devctl client verifies the
whole path: raw passthrough, safe pass, exact limit, veto with no forwarded bytes, and the
statistics counters. It is not a DDK-generated hardware driver and the repository says so
plainly.
