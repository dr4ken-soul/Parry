# Parry — Build and verification guide

> **BUILT AND VERIFIED 2026-12-12.** This file is now the build and verification record, not
> a plan. The application, the native C target, the QNX 8.0 build and target run, the hosted
> deployment and the documentation are all built and evidenced in this repository; see §5 and
> `AUDIT.md` for what is verified and what still needs the account owner (the submission form;
> the demo video is published at https://youtu.be/KjAqP_Woa80).

## 0. Complete implementation rule

**Command to any agent reading this file.** "Build completely" means implement everything from
beginning to end: every requested feature, function, integration, configuration, and
deployment, including actual live integrations, not just local implementations, mockups, or
partial builds. Nothing may be skipped, postponed, or left unfinished. Complete the
implementation, run all possible tests, verify functionality, and fix every issue found. The
only acceptable remaining steps are (1) `.env` credentials or secrets that require the user's
input, and (2) final live testing or confirmation that requires the user's participation.
Never claim completion while work is unfinished. If genuinely blocked by an external
dependency or permission, clearly explain the blocker and what is needed. **Definition of
done:** everything requested fully built, integrated live, configured and verified, nothing
outstanding except the two permitted steps.

## 1. Before implementation

1. **Approval.** User approves all four documents. Read `GATE_DECISIONS.md` for status.
2. **Logo & favicon.** Supplied 2026-12-09 and verified: `assets/parry-logo.png` (white
   angular P mark, 1254×1254 RGBA — header, footer) and `assets/parry-favicon.png` (white
   guard glyph on a dark chip, 1254×1254 — favicon) in the GitHub repo, per
   `FRONTEND_SPEC.md` §4. At build, downscale the favicon to 16/32/48px + apple-touch 180
   (simple resizes, no design change). Do not recolour or alter either mark without explicit
   user approval. If ever absent, ship the typeset wordmark and log the blocker. Never
   generate or draw a mark.
3. **Imagery (user-chosen, repo-resident).** The chosen images live in the project GitHub
   repository (https://github.com/dr4ken-soul/Parry) under `assets/`. Take them from there
   and apply `FRONTEND_SPEC.md` §11 (roles, crops, fallbacks). Do not create brief/manifest
   files; do not regenerate or edit the user's images. A1 = hero background; A2–A4 = beat
   illustrations, captioned `Illustration`.
4. **Tooling installs (do first, never ask, never substitute).** Blender (blender.org; free,
   no account or login), Node.js 20+, and `three`/`@react-three/fiber` via npm are plain
   local installs. If any is missing, install it and continue. Blender runs headless
   (`blender --background --python <script>`) to model the machine line (A5), export
   `machine-line.glb` for the web runtime, and render the poster (A6) from the same scene.
   If anything unexpectedly needs a login or connection, stop and guide the user through it.
   If installation is impossible, report a blocker with the exact failure — never downgrade
   the design. **Blender skill file (binding):** read the full repo
   https://github.com/ahujasid/mcp-for-blender before any Blender work and follow it for
   setup and operations (one-line installer `curl -LsSf https://www.mcp-for-blender.com/
   install.sh | sh` or `uvx mcp-for-blender setup`; add-on via `uvx mcp-for-blender
   install-addon`, enabled in Blender preferences; connect via the N-panel "MCP for
   Blender" tab — walk the user through these clicks). Use its tools to model, light,
   render, and export glTF for the machine line; if the connection cannot be established,
   drive Blender headless via CLI with the same operations. Do not use its optional
   Meshy/Sketchfab/PolyHaven/Rodin asset services.
5. **QNX access.** Register QNX SDP 8.0 (free) through QNX Everywhere. Install the QEMU
   x86_64 target and the qcc toolchain. Run the SDP Quick Start to confirm a hello-world
   boots in QEMU before anything else. **Done and reproducible:** `.github/workflows/qnx-build.yml`
   performs the licensed headless install, builds with `qcc`, boots the QEMU x86_64 image and
   captures the target's own measurements, which are stored in `bench/results-qnx.json` and
   `bench/results-qnx-sched.json`.
6. **Runtime check.** Node.js 20+ for the bridge and console; Python 3.10+ for offline model
   training only. Confirm current versions of every package in `APP_BLUEPRINT.md` §10 at
   install time; pin exact versions in the lockfile.
7. **No secrets.** This project has no runtime API keys. The bridge binds localhost only.

## 2. Build sequence

1. **QNX passthrough core.** Resource manager at `/dev/parry` (resmgr/iofunc/devctl), commands
   pass through unmodified. Golden-path test: simulated controller writes commands, plant
   receives them, byte-identical. This is the plug-and-play contract: an existing app swaps its
   actuator fd to `/dev/parry` and keeps working.
2. **Timing harness.** `ClockCycles()` measurement around the guard path; histogram exporter
   (p50/p99/p99.9/max) to JSONL telemetry. Prove the passthrough adds no measurable noise
   first.
3. **Model and decision.** Offline Python trainer (scripted unsafe/safe command dataset from
   the sim dynamics), export weights to C arrays, forward pass in C with measured WCET.
   Decision policy: pass / limit (clamp) / veto with reason codes `joint_limit`, `velocity`,
   `collision`, `workspace`, `payload`.
4. **Sim and scenarios.** 3-DOF arm plant + scripted controller on QEMU as QNX processes.
   Scenarios: `baseline_safe`, `joint_limit`, `collision`, `cpu_stress` (priority-1 CPU hog).
5. **Telemetry + bridge.** Target publishes newline-delimited JSON over TCP (io-sock sockets);
   QEMU `hostfwd` to host; Node bridge relays to SSE `/api/stream` and forwards control POSTs
   to the target's control port.
6. **Console.** Shell + live stream + gate band + evidence drawer + latency panel + partition
   panel + scenario runner, per `FRONTEND_SPEC.md` §6. REPLAY fallback with labelling.
7. **Benchmarks.** Harness run on QNX and Linux baseline (same sim logic, `clock_gettime`),
   writing `bench/results.json`. The `/benchmarks` page reads only this file.
8. **Landing, footer, docs, codelab.** Hero stream, the 3D machine line (scroll-scrubbed
   R3F journey), how-it-works beats (approved generated illustrations), evidence teaser
   (measured or "measurement pending"), quick start, and the **F1 footer** (giant PARRY
   wordmark with pointer-tracked sheen, facts plate, honesty line, dynamic year).
   `/docs`: build/run (QEMU, qcc), `/dev/parry` API reference, integration guide, and the
   codelab "Build a device-class safety guard on QNX 8.0".
9. **Polish pass.** §3 matrix, mobile 360px, always-on motion audit (no toggle, no
   reduced-motion branch anywhere), contrast, keyboard-only run.
10. **Demo video and submission.** §5.

## 3. Test and acceptance matrix

**Guard core.** Passthrough is byte-identical; every decision carries a reason code and a
measured latency; forward-pass WCET measured and reported; a veto never modifies the command
it blocks (the plant sees nothing); a limit produces exactly the clamped command.

**Timing.** Histogram percentiles computed from raw samples (no estimation); the budget figure
is labelled a design budget; measured values shown; the `cpu_stress` scenario keeps the guard's
partition budget and control-loop timing within spec while a hog runs in another partition
(aps stats recorded).

**Telemetry.** Every message validates against the `DecisionMsg` schema (`APP_BLUEPRINT.md`
§5); malformed lines are dropped and counted, never crash the bridge; REPLAY fixtures are
labelled everywhere; going offline shows the offline strip and never fabricates live data.

**Frontend.** All four routes direct-linked and refreshable; keyboard-only: navigate feed →
open evidence → run scenario → close; 360px with no horizontal overflow; contrast measured on
default, hover, focus, disabled, pass, limit, veto pairs; charts have text-table alternatives;
no layout shift on reserved panel boxes.

**3D machine line.** Scroll scrub is reversible and native-scrolling is preserved; DOM labels
and the text alternative are present; poster A6 appears on WebGL failure and while loading;
rAF pauses when the section is offscreen or the tab hidden; the repo contains no flat SVG or
image stand-in for the scene.

**Motion (always on).** The repo contains **no** `prefers-reduced-motion` branch, no motion
toggle, and no user-facing switch that disables animation anywhere. Every motion contract in
`FRONTEND_SPEC.md` §7 runs unconditionally on every mount; all motion is interruptible and
input is never blocked by animation.

**Footer and assets.** F1 sheen tracks the pointer with an intentional resting state; year is
computed at render; facts plate collapses to 2 columns on mobile. Every image is the
user-supplied repo file at its canonical name; none is presented as product proof.

**Evidence honesty.** Screenshot-check that no number appears anywhere without a source
(telemetry, `bench/results.json`, or a "measurement pending" label). Grep the build output for
`REPLAY` labelling correctness.

## 4. Deployment and demo setup

- **Console:** static/Node host (Vercel or equivalent). The bridge is a small Node process the
  user runs locally against QEMU; document the exact commands in `/docs`.
- **Public server target:** the hosted app can also run the guard itself so that any visitor
  (including judges) can drive scenarios without installing anything. Two engines, in order:
  1. the compiled native C guard (`runtime/parry_sim`) when the platform can execute it;
  2. `lib/native-guard.ts`, a TypeScript port proven identical to the C guard by
     `tests/guard-parity.test.ts`, which runs the same weights, thresholds and evaluation order.
  The engine is chosen by an actual execution probe, not by file presence: the Vercel function
  runtime cannot execute the binary, so the hosted site runs the parity-proven port. The console
  names the active engine in the status strip (`host-simulator (native C guard)` or
  `server-guard (TypeScript port of the native C guard)`) and states that it is **not** a QNX
  target. `GET /api/demo` reports which engine is live and returns real measured decisions.
- **Self-hosted demo target:** `demo/Dockerfile` builds the native simulator and runs it beside
  the Node bridge (`docker build -f demo/Dockerfile -t parry-demo-target .`), or use
  `scripts/start-server.sh` on a plain Linux host. Both are labelled `host-simulator`.
- **CI build:** `.github/workflows/qnx-build.yml` installs QNX Software Center on a GitHub
  runner, verifies the published installer MD5, activates the licence, installs SDP 8.0, builds
  with `qcc` and generates the QEMU image. Reproducible CI is evidence, not a shortcut: the
  repository, the toolchain version and the exact commands are all in the workflow. It requires
  two repository secrets (`MYQNX_USER`, `MYQNX_PASSWORD`) and is triggered manually from the
  Actions tab.
- **Demo machine:** QEMU x86_64 with QNX 8.0 image, `hostfwd` for telemetry (9700) and control
  (9701); bridge on localhost; browser on the console.
- **Repo:** public GitHub, MIT licence file at top level (About section detects it), created
  during the submission period.

## 5. Submission plan (winning strategy — execute all)

1. **Category:** **Robotics & Medical** (re-decided 2026-12-12 after review of the official
   rules). The earlier choice was Low-level Software, whose description names the QNX Driver
   Development Kit; Parry is built with the SDP 8.0 toolchain on the standard resource-manager
   framework, so that wording did not match the build, while Robotics & Medical — "real-time
   applications where timing, safety, or reliability is critical" — describes Parry exactly.
   Judging criteria are identical across categories, and the Best Codelab/Tutorial and Best
   Use of QNX-Specific Technologies prizes are category-independent. The paste-ready form text
   for both options is in [`SUBMISSION.md`](SUBMISSION.md). Repo README carries an "Evidence of QNX use"
   section naming: resmgr framework (`resmgr_attach`), `iofunc`/`devctl` command path,
   microkernel message passing, sporadic/priority scheduling, `ClockCycles()`, `slog2`, io-sock
   BSD sockets, QEMU x86_64, qcc. QNX OS 8.0 does not support adaptive partitioning, so
   `sched_aps` is not listed as QNX 8.0 evidence and the limitation is stated plainly. The
   submission description repeats these, and frames the impact as **"why real-time, not just
   AI"**: a learned guard without bounded deterministic timing is a liability; QNX's scheduling
   and the guard's own measured latency are what make it trustworthy.
2. **Codelab (mandatory):** complete tutorial at the repo `codelab/` (and published, e.g.
   GitHub Pages or a markdown codelab); URL entered in the designated submission field.
3. **What to submit:** repo URL (public, licensed, all source + build/run instructions
   specifying QNX 8.0, QEMU x86_64, qcc), text description, <3-minute demo video on public
   YouTube, category selection, codelab URL.
4. **Demo video script (<3 min, no copyrighted music, no third-party trademarks):**
   - 0:00 hook — a veto event live in the console (the veto beat).
   - 0:20 the problem — one line: unsafe commands reach motors in microseconds; guesswork is
     not a safety argument.
   - 0:50 how it works — `/dev/parry` in the message path; predict → decide → pass/limit/veto.
   - 1:30 evidence — QNX latency histogram vs Linux baseline; the scheduling stress run
     where control timing holds.
   - 2:10 QNX evidence — repository APIs on screen (resmgr/ClockCycles/sporadic scheduling).
   - 2:40 close — "why real-time, not just AI", repo link.
5. **Rules checklist:** newly created project (Nov 2 – Dec 15 window), one category, video
   under 3 minutes, public repo, MIT licence, codelab linked, public live demo target
   deployed so judges can run LIVE scenario/stress controls from the hosted site — either the
   built-in server target or `demo/Dockerfile` labelled `host-simulator` — with no fabricated
   claims. The paste-ready form text, the category rationale and the two bonus-prize entries
   are in [`SUBMISSION.md`](SUBMISSION.md).

## 6. Blockers to disclose rather than paper over

- Logo file absent at build time → typeset wordmark + logged gap. **Resolved:** `parry-logo.png`
  and `parry-favicon.png` ship in `assets/` and are used by the app.
- Any measured figure that cannot be produced → label "measurement pending", never invent.
- QEMU timing noise that invalidates a measurement → report and fix the harness, never round
  into a claim.
- Anything in the no-substitution list that cannot be implemented → say so and ask.

## 7. Complete implementation rule (restated)

The rule in §0 is binding for every agent on this project. "Build completely" = everything,
live, tested, verified; only user-supplied secrets and user-participatory final testing may
remain; unfinished work is never reported as complete.
