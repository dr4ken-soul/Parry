# CLAUDE.md — Parry

> **APPROVED AND BUILT (2026-12-12).** The build below is implemented and verified, including a
> real QNX 8.0 target build and run. The rules in this file still govern any further change:
> edits to this file need the user's explicit approval, every published number must be measured
> or labelled, and nothing may be presented as QNX evidence unless it came from the QNX target.

## What Parry is

Parry is a transparent AI motion-safety guard for QNX 8.0. It is a resource manager that sits in
the message path between a robot controller and its actuators at `/dev/parry`. Every command
passes one last gate: a small learned forward-dynamics model predicts the physical outcome, and
the guard passes the command, reshapes it (clamp/limit), or vetoes it. The added latency is
measured on every command and kept inside a 100µs design budget; QNX 8.0's sporadic/priority
scheduling keeps the safety path from starving the control loop (QNX OS 8.0 does not provide
adaptive partitioning, so none is claimed).

Built for the QNX Global Hackathon (qnx.devpost.com), deadline 2026-12-15 14:00 EST.
Category: **Robotics & Medical** — "real-time applications where timing, safety, or reliability
is critical", which is what Parry is. The earlier choice was Low-level Software, whose
description names the QNX Driver Development Kit; Parry is built with the SDP 8.0 toolchain on
the standard resource-manager framework, so that wording did not match the build. The rules
allow one category per submission, and the Best Codelab/Tutorial and Best Use of
QNX-Specific Technologies prizes are category-independent. See `SUBMISSION.md`.

## Read these before touching anything

| File | What it settles |
|---|---|
| `GATE_DECISIONS.md` | what is approved, proposed, deferred; naming; the missing-file notes |
| `FRONTEND_SPEC.md` | tokens, exact Tailwind classes, per-screen composition, motion contracts |
| `APP_BLUEPRINT.md` | architecture, data contracts, state ownership, install plan |
| `BUILD_GUIDE.md` | build order, verification matrix, deployment, submission plan |

## Identity and design rules

- Name: **Parry**. Single word, no tagline in the wordmark. Device node: `/dev/parry`.
- Dials: DESIGN_VARIANCE 7 · MOTION_INTENSITY 7 · VISUAL_DENSITY 7.
- Fingerprint: the last gate on the actuator wire. The live decision stream is the hero and the
  imagery; hairlines, 2px radii, dark instrument field, mono-forward type.
- Motion: **ALWAYS ON. No toggle, no reduced-motion branch, nothing disableable — for
  anything, including OS settings (user directive).** The full motion map in
  `FRONTEND_SPEC.md` §7 plus cinematic elements are mandated: the scroll-scrubbed 3D machine
  line, the row-to-drawer expansion, 320ms page transitions, and the footer light sheen.
- 3D: the interception diagram is a **real 3D scene** — Blender-authored (controller → gate →
  actuator machine line), exported to glTF, run by React Three Fiber with a scroll-scrubbed
  camera journey. A flat SVG, a static picture of 3D, or a half-built scene is a failed build.
  Poster render (Blender) is the WebGL-failure fallback only.
- Imagery: the user chooses every image; the files live in the project GitHub repository
  (`assets/` — https://github.com/dr4ken-soul/Parry). Agents find them in the repo and apply `FRONTEND_SPEC.md` §11 (roles, crops,
  fallbacks). Do not create brief/manifest files; do not regenerate, edit, or substitute the
  user's images. Supplied art is never product proof.
- Footer: F1 giant wordmark (`PARRY`) with pointer-tracked light sheen, facts plate, honesty
  line, dynamic year. The motion toggle that earlier drafts contained is removed everywhere.
- Type: IBM Plex Mono leads (data, stream, labels, every number, tabular), Instrument Sans for
  prose and display.
- Status tokens `--pass` / `--limit` / `--veto` are reserved for verdicts and may never be used
  decoratively. Every verdict is also a word, never colour alone.
- Icons: hand-authored inline SVG only. No icon package, no emoji, no typed glyphs.
- **Logo & favicon:** user-supplied in the GitHub repo: `assets/parry-logo.png` (white
  angular P mark, 1254×1254 RGBA — header and footer) and `assets/parry-favicon.png` (white
  guard glyph on a dark chip, 1254×1254 — favicon; downscale to 16/32/48px + apple-touch at
  build, no design change). Never invent, trace, recolour, crop, generate, or upscale a
  brand mark — any design change requires explicit user approval. Placement is reserved in
  `FRONTEND_SPEC.md` §4. If a file is ever absent at build time, render the typeset wordmark
  and log the blocker; do not draw a placeholder symbol.

## WINNING STRATEGY — standing commands

**These are commands, not notes. Any agent reading this file must execute all of them.**

1. **Category: Robotics & Medical.** Submit under this category — the rules allow exactly one
   category per entry, and this is the one that describes Parry: a real-time motion-safety
   guard for a 3-DOF arm with measured timing, fail-closed vetoes and a deterministic policy.
   Position Parry as a safety-critical real-time component whose safety argument is "why
   real-time, not just AI". Keep the QNX resource-manager architecture (`resmgr_attach`,
   `iofunc`, `devctl`, `slog2`, microkernel message passing, `SCHED_SPORADIC`,
   `ClockCycles()`) as the evidence of QNX use, and state plainly that Parry is built with the
   SDP 8.0 toolchain rather than a DDK-generated driver. Do not claim the Driver Development
   Kit, and do not file the same project a second time in another category. Enter the two
   category-independent bonus prizes as well: Best Codelab/Tutorial and Best Use of
   QNX-Specific Technologies.
2. **Codelab is a required deliverable.** Produce a complete tutorial ("Build a device-class
   safety guard on QNX 8.0") with copy-runnable code and enter its URL in the designated
   submission field. Do not skip it for time.
3. **Evidence of QNX use must be explicit.** The repository README and the submission description
   must name the exact APIs and mechanisms: `resmgr_attach` / resource-manager framework,
   `iofunc` + `devctl` command path, microkernel message passing (`MsgReceive`/`MsgSend` path),
   sporadic/priority scheduling, `ClockCycles()` latency measurement, `slog2` logging, io-sock
   BSD sockets for telemetry, QEMU x86_64 target, qcc toolchain. Never say merely "runs on QNX".
   QNX OS 8.0 does not support adaptive partitioning, so `sched_aps` is **not** QNX 8.0 evidence:
   name the sporadic/priority path that the target actually uses, and keep the APS limitation
   stated wherever the scheduling story is told.
4. **Frame impact as "why real-time, not just AI."** In the README, the submission description,
   and the demo video: an AI guard without bounded, deterministic timing is a liability; QNX's
   deterministic scheduling and the guard's own measured latency are what make it safe to trust.
   Keep this argument verbatim in substance.
5. **Submission hygiene:** public GitHub repo created during the submission period, open-source
   licence file visible in the repo About area, build/run instructions naming QNX version
   (8.0), target (QEMU x86_64), and toolchain (qcc), demo video under 3 minutes on public
   YouTube with no third-party trademarks or copyrighted music.

## Functional guardrails

- Every number the product shows is measured (from `bench/results.json`, the QNX target
  artifacts `bench/results-qnx.json` and `bench/results-qnx-sched.json`, or live telemetry) or
  labelled `measurement pending`. Never invent a latency, a percentage, a benchmark, or a
  screenshot. If a number is not from a real run, it does not ship.
- Replay/fixture data is labelled `REPLAY` with its source run date everywhere it appears. No
  fixture may ever present as live telemetry.
- The hosted app may run the guard itself so that any visitor can drive scenarios. When it does,
  the console names the engine that is running — `host-simulator (native C guard)` when the
  compiled C simulator executes, otherwise `server-guard (TypeScript port of the native C
  guard)` — and states that it is **not** a QNX target. The engine is chosen by an execution
  probe, never by file presence, and the TypeScript engine must keep passing
  `tests/guard-parity.test.ts`, which requires it to match the native C guard's verdicts,
  reasons, risk and applied commands across all four scenarios.
- The 100µs figure is a **design budget**, stated as such. On-screen claims show measured
  values from the harness.
- No secret reaches the client bundle. There are no runtime API keys; the bridge binds
  localhost. Grep the build output before claiming done.
- The model is a tiny C inference core with weights exported from the offline Python trainer.
  No heavy ML runtime on the target. WCET of the forward pass is measured and reported.
- Demo evidence must show: one veto event live in the console, the latency histogram (QNX),
  the Linux baseline comparison, and a priority-isolation stress run where control timing
  holds. If a piece cannot be produced, say so; never fake it.
- Accessibility equivalents (reduced motion, keyboard paths, text alternatives for charts) are
  required states of the same component, not degraded fallbacks and not optional
  (`FRONTEND_SPEC.md` §9).

## TOOLING — INSTALL, DO NOT ASK

**Command to any agent reading this file.** Blender, Node.js, and npm packages are ordinary
local installs: no accounts, no logins, no cloud services.

- If a required tool is missing at build time, **install it and continue**: Blender from
  blender.org (free; run headless via `blender --background --python <script>` for glTF
  export and poster rendering), Node.js 20+, `three`/`@react-three/fiber` via npm, QNX SDP
  8.0 via QNX Everywhere, QEMU via the system package manager.
- **Blender skill reference (binding):** before any Blender work, read the FULL repository
  https://github.com/ahujasid/mcp-for-blender — README, guides, tool definitions, all of it —
  and use it as the skill file for driving Blender. Install per its README (one-line:
  `curl -LsSf https://www.mcp-for-blender.com/install.sh | sh`, or `uvx mcp-for-blender
  setup`; Blender add-on via `uvx mcp-for-blender install-addon`, enabled in Edit →
  Preferences → Add-ons; connect via the N-panel "MCP for Blender" tab → Start MCP Server).
  Guide the user through any step they must click. Use its tools for modeling, materials,
  lighting, rendering, and glTF export. If the MCP connection cannot be established, fall
  back to headless Blender CLI (`blender --background --python`) with the same operations.
  Its optional external asset/generation services (Meshy, Sketchfab, PolyHaven, Rodin) are
  NOT used for Parry — the machine line is modeled by hand; never fabricate content.
- If anything unexpectedly requires connecting or logging in, pause and walk the user through
  the steps, one at a time.
- If installation is genuinely impossible in the environment, report a blocker with the exact
  failure output. Never substitute a lesser design because a tool is missing.

## NO-SUBSTITUTION RULE

**This is a command, not advice. Any agent reading this file must follow it.**

Anything used to produce or design anything must be used as it is. There is no alternative, no
fallback, no simplified version, no half-measure.

- If a chosen tool or technique is difficult, install it and make it work. The resource-manager
  architecture, the measured-latency harness, the adaptive-partitioning demo, the SSE telemetry
  pipeline, the live-stream hero, the veto beat, the Blender→glTF→React Three Fiber machine
  line, the always-on motion system, and the giant-wordmark footer with light sheen are the
  design. A hand-rolled stand-in, a flat SVG where 3D is specified, a static screenshot where
  live data is specified, a motion toggle, or a quieter effect is a failed build, not a
  fallback.
- If something hits a limit (QEMU timing noise, frame budget, build error), retry: diagnose,
  fix, re-measure. Exhausted retries are a blocker to report, never a licence to downgrade.
- Never cut a scenario, skip the stress test, shorten verification, drop a route, or ship a
  lesser visual to reach green.
- Scoping a feature out is the user's decision alone. Ask; do not decide by omission.

## COMPLETE IMPLEMENTATION RULE

**This is a standing command. Any agent reading this file must follow it.**

Whenever the user says **"build completely"**, it means: implement everything from beginning to
end. Every requested feature, function, integration, configuration, and deployment. This
includes actual live integrations, not just local implementations, mockups, or partial builds.

Nothing may be skipped, postponed, or left unfinished. Complete the implementation, run all
possible tests, verify functionality, and fix every issue found.

The only acceptable remaining steps are (1) `.env` credentials or secrets that require the
user's input, and (2) final live testing or confirmation that requires the user's
participation.

Never claim a task is complete while any implementation remains unfinished. If genuinely
blocked by an external dependency or permission, clearly explain the blocker and exactly what
is needed.

**Definition of done:** everything requested is fully built, integrated live, configured and
verified, with nothing outstanding except the explicitly permitted steps above. This rule is a
command and must be executed, not advisory.
