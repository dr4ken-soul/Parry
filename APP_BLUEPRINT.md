# Parry — Application Blueprint

> **IMPLEMENTED SPECIFICATION — BUILT AND AUDITED 2026-12-12.** Companion to
> `FRONTEND_SPEC.md`; decisions and their status live in `GATE_DECISIONS.md`. Every criterion in
> §10 has been checked against the running build, the QNX 8.0 target and the committed evidence.
> The only items still open are the demo video and the submission form, both of which need the
> account owner's action.

## 1. Blueprint status and source of truth

- **Project:** Parry (transparent AI motion-safety guard for QNX 8.0). **Date:** 2026-12-09.
  **Status:** Built, verified on the QNX 8.0 target, audited 2026-12-12.
- **Repository:** `https://github.com/dr4ken-soul/Parry` (public). Built from scratch; no
  pre-existing code, tokens, or components to preserve.
- **Approved gates:** 0–8 decisions recorded in `GATE_DECISIONS.md`. Statement types:
  **[U]** user-provided · **[D]** decision (gate-approved) · **[P]** proposed · **[A]** assumption.

### System boundary

```text
Browser (Next.js console)
   │  SSE /api/stream (decisions, latency, status, partition)
   │  POST /api/control (scenario run/stop)      [P]
   ▼
Host bridge (Node 20+, localhost)  ── TCP 9700 ◀── telemetry ── QNX target (QEMU x86_64)
   │                                    TCP 9701 ◀── control  ──   │
   └── serves fixtures (REPLAY) when the target is absent           │
                                                          /dev/parry (resmgr)
                                                          ├─ model.c (tiny MLP, C)
                                                          ├─ sim arm plant + controller
                                                          └─ sporadic/priority guard scheduling
                                                          (QNX 8.0 has no adaptive partitioning)

Hosted deployment: the same app can run the guard itself so any visitor can drive scenarios —
compiled native `parry_sim` when the platform can execute it, otherwise the TypeScript port
proven identical by `tests/guard-parity.test.ts`. The active engine is named in the UI and is
never presented as QNX.
```

Parry owns: the guard core, the sim, the telemetry publisher, the bridge, the console, the
bench harness, the codelab. Parry does not own: QNX SDP licensing (free non-commercial via
QNX Everywhere), QEMU, or the user's demo machine. The Linux baseline harness is a measurement
tool, not a product feature.

## 2. Product structure

### Repository layout

```text
parry/
├── app/
│   ├── page.tsx                landing (hero stream, diagram, beats, evidence, quick start)
│   ├── console/page.tsx        live telemetry workbench
│   ├── benchmarks/page.tsx     measured QNX vs Linux evidence
│   ├── docs/page.tsx           build/run + /dev/parry API + integration + codelab
│   ├── api/stream/route.ts     SSE relay from the bridge [P: bridge may serve SSE directly]; `?live=1` runs the hosted server target
│   ├── api/control/route.ts    scenario control proxy [P]
│   ├── api/demo/route.ts       hosted-target health probe: active engine + real decisions
│   └── layout.tsx
├── components/
│   ├── stream/                 GateBand, DecisionFeed, DecisionCard
│   ├── console/                EvidenceDrawer, LatencyHistogram, PartitionPanel, ScenarioRunner, StatusStrip
│   ├── scene/                  PipelineScene (R3F canvas, camera spline, DOM labels, poster fallback)
│   └── ui/                     buttons, chips, panel, switches, offline strip
├── blender/                    machine-line .blend source + export config → public/scene/*.glb + poster A6
├── bridge/                     Node TCP→SSE relay + control forwarder + fixture server
├── qnx/
│   ├── parry/                  resource manager: resmgr_attach /dev/parry, devctl commands
│   ├── model/                  inference core + generated weights.h
│   ├── sim/                    arm plant + scripted controller + scenario scripts
│   ├── telemetry/              TCP JSONL publisher (io-sock sockets)
│   ├── bench/                  ClockCycles harness + sporadic/priority stress driver
│   └── build/                  Makefiles / qcc buildfiles
├── lib/                        shared contracts, stream reducer, native-guard TS port, server-live target
├── demo/                       container that runs the native simulator + bridge (self-hosted demo target)
├── runtime/                    compiled native simulator shipped with the hosted function
├── model/                      Python trainer + weight export script (offline only)
├── bench/                      results runner (QEMU + Linux) → results.json, results-qnx.json, results-qnx-sched.json
├── fixtures/                   sample-run.jsonl (REPLAY-labelled)
├── codelab/                    tutorial source (required deliverable)
├── assets/                     parry-logo.png + parry-favicon.png (user-supplied) + user-chosen imagery (GitHub repo)
└── .env.example                (no runtime secrets; documented for parity only)
```

### Route map

| Route | Purpose | Entry | Direct link/refresh | Back | State kept |
|---|---|---|---|---|---|
| `/` | story + quick start | public | yes | normal | hero stream prefers live, falls back to REPLAY |
| `/console` | live guard telemetry | public | yes | normal | SSE state; selected decision id in URL query `?d=` |
| `/benchmarks` | measured evidence | public | yes | normal | none (static read of results.json) |
| `/docs` | build/run + API + codelab | public | yes, with `#` anchors | normal | anchor |

Navigation: slim fixed top bar (brand + 4 routes + motion toggle on mobile in footer only). No
hamburger: route names fit a scrollable tab strip on narrow screens. Keyboard: standard
document order; skip link to main.

## 3. User flows and interaction contracts

### 3.1 Console flow

```text
offline → connecting → live → (bridge lost) → reconnecting → live
   └─ REPLAY mode whenever the bridge is absent, labelled with the fixture run date
   └─ server target mode: the hosted app runs the guard itself so any visitor can
      drive scenarios; the target label states which engine is running
live → select decision → evidence drawer → close (focus returns to the row)
live → run scenario → running (elapsed) → results row appended to feed
live → stress toggle → partition panel updates alongside latency histogram
```

| Flow / action | Trigger | State / side effect | Feedback | Recovery |
|---|---|---|---|---|
| Stream connect | page load | SSE subscribe | status strip: `Connecting` → `Live` | auto-retry with backoff; `Reconnect` button |
| Inspect decision | click / Enter on feed row | drawer opens; `?d=<seq>` | evidence content + focus to drawer heading | Esc/Close returns focus to the row |
| Run scenario | `Run` in ScenarioRunner | control POST → target | button `Running` + elapsed counter | `Stop` aborts; feed keeps results so far |
| Stress toggle | switch | control POST (hog on/off) | partition bars animate to new usage | toggle off; scenario unaffected |
| Filter feed | decision-type chips | feed filter | counts update; stream continues | `Clear` restores |

### 3.2 Gesture and input ownership

| Surface | Owns | Yields | Keyboard alternative |
|---|---|---|---|
| Decision feed | ↑↓ row movement, Enter, click | page scroll | full |
| Evidence drawer (desktop rail / mobile sheet) | Esc, its own vertical scroll | page scroll; sheet drags to dismiss [P] | Close button |
| Histogram | hover tooltip only | everything | text table equivalent |
| Page | normal scroll | browser | — |

No custom gestures beyond the mobile sheet dismiss. `touch-action` untouched on the page.

## 4. State model and ownership

| State | Owner | Source of truth | Lifetime |
|---|---|---|---|
| `connection` | console route | SSE events / bridge heartbeat | session |
| `decisions[]` | console route | SSE (`decision` events), capped ring buffer (2,000) | session |
| `selectedDecisionId` | URL query `?d=` | feed row id | session, deep-linkable |
| `latency` (histogram + percentiles) | console route | SSE (`latency` events) aggregate | session |
| `partitions` | console route | SSE (`partition` events) | session |
| `scenarioState` | console route | POST → SSE (`status` events) | one run |
| `replayMeta` | fixture header | `fixtures/sample-run.jsonl` | while offline |
| `benchResults` | static import | `bench/results.json` (build-time) | permanent |

**Motion state:** none exists. Motion is always on by user directive; there is no preference
store, no toggle, and no reduced-motion branch anywhere in the product.

One value drives dependents: `selectedDecisionId` drives the drawer, the row highlight, and the
URL. Nothing copies it.

## 5. Data contracts

### 5.1 DecisionMsg (target → bridge → console)

```ts
type DecisionMsg = {
  v: 1;
  t: number;                     // ns, CLOCK_MONOTONIC on target
  seq: number;                   // monotonic
  joints: number[];              // current positions (rad), length 3
  vels: number[];                // current velocities (rad/s)
  cmd: number[];                 // commanded setpoints
  decision: 'pass' | 'limit' | 'veto';
  risk: number;                  // 0..1 model score
  predicted: { overshoot: number[]; collision: number };  // per-joint overshoot, collision score
  applied: number[] | null;      // clamped command when decision = limit
  reason: 'joint_limit' | 'velocity' | 'collision' | 'workspace' | 'payload' | null;
  latency_ns: number;            // measured guard time (ClockCycles converted)
  partition: { cpu_pct: number; budget_ns: number };
};
```

### 5.2 Other SSE events

```ts
type SseEvent =
  | { type: 'decision'; msg: DecisionMsg }
  | { type: 'latency'; bucket: number; p50: number; p99: number; p999: number; max: number; n: number }
  | { type: 'partition'; guard_pct: number; sim_pct: number; hog_pct: number | null }
  | { type: 'status'; state: 'connecting' | 'live' | 'replay' | 'offline'; run_date?: string; target?: string }
  | { type: 'scenario'; name: string; state: 'running' | 'done' | 'stopped' | 'failed'; elapsed_ms: number };
```

`status.target` names the running target when the connection is live (`host-simulator (native C
guard)` or `server-guard (TypeScript port of the native C guard)`). It is absent for REPLAY.

### 5.3 Control (console → bridge → target) [P]

`POST /api/control { action: 'scenario', name } | { action: 'stress', on: boolean } |
{ action: 'stop' }` → bridge forwards over TCP 9701; response `202` + state observed via SSE.
Malformed or unknown actions return `400` with a named error. With the hosted server target the
same actions are carried on the stream connection parameters (`?live=1&scenario=…&stress=1`),
so no server-side session state is required.

### 5.4 Bench results (static)

`bench/results.json`: `{ generated: ISO-date, target: 'qnx-8.0-qemu-x86_64' | 'linux-baseline',
samples: number, p50_ns, p99_ns, p999_ns, max_ns, scenarios: {...} }`. The site renders exactly
this file. If absent at build time, `/benchmarks` shows "No measured run on record yet" and the
landing evidence teaser shows "Measurement pending first run".

## 6. Integrations, permissions, privacy

| Integration | Purpose | Data | Auth | Failure |
|---|---|---|---|---|
| Host bridge (localhost) | telemetry relay | DecisionMsg stream | none (localhost) | offline strip + REPLAY |
| Hosted server target | runs the guard in the deployed app so any visitor can drive scenarios | DecisionMsg stream, computed on the server | none (public) | falls back to the parity-proven TypeScript port, then to REPLAY |
| QEMU target (TCP 9700/9701) | telemetry + control | JSONL | none (hostfwd) | bridge retries, marks offline |
| Google Fonts stylesheet | IBM Plex Mono + Instrument Sans | none | none | system fallback fonts |

No analytics, no accounts, no external APIs, no secrets. User data collected: none. The console
is read-only telemetry plus scenario triggers. Against a local target those triggers affect only
the user's own QEMU sim; against the hosted server target they affect that one shared simulator
instance, which is why the target is labelled and why the Docker self-hosted variant exists for
anyone who wants an isolated instance.

## 7. Component and code organization

| Module | Responsibility | State owner |
|---|---|---|
| `bridge/` | TCP→SSE relay, control forwarder, fixture server | process-level |
| `components/stream/DecisionFeed` | ring-buffer rendering, keyboard nav, filters | props + local UI |
| `components/console/EvidenceDrawer` | decision detail; desktop rail / mobile sheet | selected id |
| `components/console/LatencyHistogram` | SVG histogram + percentile readout + text table | props |
| `components/console/PartitionPanel` | aps budget/usage bars | props |
| `components/scene/PipelineScene` | scroll-scrubbed R3F machine line (controller → gate → actuator); DOM labels; poster A6 on WebGL failure; rAF paused offscreen/hidden (performance rule) | scroll progress |
| `qnx/parry/` | resmgr core; the one place a bug invalidates the product | pure C |
| `qnx/model/` | fixed-size forward pass, measured WCET | pure C |
| `qnx/sim/` | plant + controller + scenarios | QNX processes |

Error boundary at the route level; SSE teardown on unmount; reserved panel geometry prevents
layout shift; visibility pauses the hero vignette loop (none in the console — feed animations
are event-driven only).

## 8. Platform, accessibility, responsive

Web only. Desktop-first console; full mobile to 360px. Evidence drawer: sticky right rail on
`lg+`, bottom sheet below. Route strip scrolls horizontally on narrow screens. Semantic
landmarks, one `h1` per route, visible 2px focus rings, polite live region for decision counts
(status words, not every row), chart text alternatives, 44px targets, 200% zoom reflow,
motion always-on per directive (no toggle, no reduced-motion branch). Details in `FRONTEND_SPEC.md` §9.

## 9. Visual and motion linkage

Identity fingerprint, tokens, exact Tailwind classes, per-screen composition, and every motion
contract (including the 560ms veto beat) live in
`FRONTEND_SPEC.md` §§2–8. This blueprint does not restate them.

## 10. Dependencies and install plan

| Package | Category | Job | Licence |
|---|---|---|---|
| `next`, `react`, `react-dom` | runtime | console + site | MIT |
| `tailwindcss` | build | styling | MIT |
| `typescript` | build | types | Apache-2.0 |
| `three`, `@react-three/fiber` | runtime | 3D machine-line scene (Blender-authored glTF) | MIT |
| `@react-three/drei` | runtime (helpers only, e.g. useGLTF/Html) | scene utilities | MIT |
| `vitest` | dev | harness/schema tests | MIT |

Node 20+ stdlib for the bridge (no framework). QNX SDP 8.0 + QEMU (system installs). Python +
numpy (offline training only). **Blender** (blender.org, version pinned at build) is the 3D
authoring tool for the machine line and its poster render. All tooling is ordinary local
installation (no accounts or logins): if a required tool is missing at build time, install
it and continue (Blender runs headless via CLI for glTF export and poster render); if
anything requires connecting or logging in, guide the user step by step; if installation is
impossible, report a blocker and never substitute. Blender is driven via the mcp-for-blender
skill reference (https://github.com/ahujasid/mcp-for-blender — the agent must read the full
repository first and install per its README: one-line installer or `uvx mcp-for-blender
setup`, add-on `uvx mcp-for-blender install-addon`, connect via the Blender N-panel), with
headless Blender CLI as fallback; its external asset/generation services are not used. **Not used:** chart libraries, icon
packages, component registries, video tools, MCPs, agent skills. Versions verified at install
time against current primary documentation (SOURCE_AUDIT_LEDGER.md is absent from the bundle;
nothing is taken on trust from the catalog).

## 11. Loading, failure, lifecycle

| Resource | Loading | Failure | Recovery | Cleanup |
|---|---|---|---|---|
| SSE stream | status strip `Connecting` | backoff + `Reconnect` | REPLAY banner + fixtures | EventSource closed on unmount |
| Telemetry feed | ring buffer fills | dropped-line counter shown | bridge logs; console keeps last data | — |
| Scenario run | `Running` + elapsed | `failed` row with cause | re-run | control channel cancels |
| Repo images (A1–A4, logo, favicon) | explicit `width/height` boxes | flat `--bg` fallback | retry on next visit | lazy below fold |
| Histogram | reserved box | "Waiting for samples" | — | — |
| 3D scene | poster A6 shown while GLB loads | WebGL failure/context loss → keep poster A6, log defect | reload route | R3F store disposed, rAF cancelled on unmount |
| Repo images (A1–A4, logo, favicon) | explicit width/height boxes | flat `--bg` or surface fallback | retry next visit | lazy below fold |

## 12. Implementation sequence

| # | Milestone | Visible result |
|---|---|---|
| 1 | QNX passthrough core + golden tests | commands flow `/dev/parry` byte-identical |
| 2 | Timing harness | measured passthrough latency |
| 3 | Model + decision policy | pass/limit/veto with reason codes |
| 4 | Sim + 4 scenarios | dangerous commands exercised |
| 5 | Telemetry + bridge + SSE | JSONL reaches a browser |
| 6 | Console (stream, drawer, panels, runner) | the product interior works |
| 6b | Assets A1–A4 (user-supplied, GitHub repo `assets/`) + A7 (build, from A1) + logo/favicon (user-supplied) + Blender machine line (A5/A6) → R3F scrub | the 3D journey and imagery exist |
| 7 | Bench harness + `/benchmarks` | measured QNX vs Linux evidence |
| 8 | Landing (with 3D + F1 footer) + `/docs` + codelab | complete product surface |
| 9 | Polish, a11y (keyboard, contrast), mobile | acceptance criteria met |
| 10 | Hosted server target: the guard runs on the server so any visitor can drive scenarios, with the engine named and proven identical to the native C guard | the public site is testable without a local target |
| 11 | Demo video + submission | submitted (see BUILD_GUIDE §5) |

## 13. Acceptance criteria

- [x] Passthrough is byte-identical; every decision carries reason + measured latency.
- [x] The feed shows live telemetry or clearly labelled REPLAY; nothing in between. The hosted deployment also offers a **server target**: the same Parry guard runs on the server so any visitor can drive scenarios, with the target explicitly labelled `host-simulator (native C guard)` or `server-guard (TypeScript port of the native C guard)`. It is never presented as QNX.
- [x] Every figure on the site traces to telemetry or to a measured benchmark artifact (`bench/results.json`, `bench/results-qnx.json`, `bench/results-qnx-sched.json`); pending figures are labelled.
- [x] Stress scenario keeps guard timing within its guard budget while a hog runs (QNX 8.0: sporadic/priority scheduling; QNX 8.0 has no adaptive partitioning, so no APS claim is made). Measured on the QNX target: p99 86.5 µs against a priority-1 `SCHED_RR` hog.
- [x] The 3D machine line is real (Blender→glTF→R3F) with reversible scroll scrub, DOM labels, text alternative, and poster fallback; no flat stand-in exists in the repo.
- [x] Motion runs unconditionally everywhere; the repo contains no `prefers-reduced-motion` branch and no motion toggle.
- [x] Footer is F1 (giant wordmark + sheen + facts plate + honesty line + dynamic year); every image is the user-supplied repo file, none presented as product proof.
- [x] All four routes deep-link and refresh; keyboard-only console pass works.
- [x] 360px: no horizontal overflow; evidence usable as a sheet.
- [x] The §7 motion map runs in full on every mount; no disable path exists anywhere.
- [x] `FRONTEND_SPEC.md` and this blueprint agree on routes, schemas, states, tokens, breakpoints.

## 14. Open questions and handoff

- **Blocking:** user approval of the documents + explicit build authorisation. (Logo + favicon — supplied 2026-12-09.)
- **Assumptions:** QEMU x86_64 timing noise stays within harness tolerance (mitigate: many
  samples, medians); QNX Everywhere registration is straightforward.
- **Deferred scope:** hardware target (Raspberry Pi 5) as an optional demo path; multi-arm
  support; persistent run history.
- **Next action after approval:** milestone 1, report golden-test output.

---

## COMPLETE IMPLEMENTATION RULE

**This is a standing command to any agent reading this file.**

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
verified, with nothing outstanding except the two permitted steps above. This rule is a
command and must be executed, not advisory.
