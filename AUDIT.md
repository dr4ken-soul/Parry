# Parry build and acceptance audit

Audited: 2026-12-10. This is an implementation and evidence audit, not a safety certification.

## External constraints

1. **QNX SDP 8.0 is installed and the project is built and run on the target.** `qcc` compiles every binary for `gcc_ntox86_64`; a QEMU x86_64 image containing the Parry binaries boots and reports `QNX noname 8.0.0 ... x86pc x86_64`; the target produces its own `ClockCycles()` measurements, stored in `bench/results-qnx.json` and `bench/results-qnx-sched.json`. The build and the run are reproduced by `.github/workflows/qnx-build.yml`. Two real defects were found and fixed by this target build: the QNX build used `-std=c11`, which hides QNX's POSIX and extension declarations, and the resource-manager handlers used the pre-8.0 `iofunc_ocb_t` signature.
2. **QNX OS 8.0 does not support adaptive partitioning.** The requested APS demonstration cannot be truthfully marked complete on the mandated OS version. Host CPU-hog start/stop works, but no QNX 8.0 APS claim is made.
3. **The demo video is published.** The final film is 154 seconds and public at https://youtu.be/KjAqP_Woa80. It was recorded and published by the project owner after the build was final, as planned.
4. **Imagery:** the canonical A1–A4 images live in `assets/` and are used by the app; there is no separate candidates archive folder.

## Acceptance criteria

- **QNX passthrough byte-identical — PASS on host and target.** Native host tests compare raw command bytes on pass and prove veto writes do not reach the plant. On the booted QNX target the resource manager attaches `/dev/parry` as a character device, applies `SCHED_SPORADIC` at priority 60, and the devctl client reports `raw passthrough, safe pass, exact limit, veto, stats: PASS` — the raw passthrough bytes, the exact clamp, the veto that forwards nothing, and the counters all check out on the target. The target's own simulator produced the collision veto followed by passes with the same risk values as the host build. The raw target console is uploaded as a CI workflow artefact (`qnx/build/qemu-target/console.log`); the committed measurements are in `bench/results-qnx.json`.
- **Every decision has reason and latency — PASS on implemented paths.** Native decision records include reason, decision, original/applied commands, sequence and measured latency. Replay uses the same contract.
- **Feed is honest about live and replay — PASS.** `fixture_only` and `run_date` are validated; the UI displays REPLAY and disables target controls. Live host telemetry uses `fixture_only: false`. The hosted server target names the engine that is running (`host-simulator (native C guard)` or `server-guard (TypeScript port of the native C guard)`) and states that it is not a QNX target.
- **Public live demo target — PASS.** Two paths, both verified: (1) the hosted app runs the guard itself — the compiled native `parry_sim` when the platform can execute it, otherwise the TypeScript port in `lib/native-guard.ts`, which `tests/guard-parity.test.ts` proves identical to the C guard across all four scenarios. The engine is chosen by an execution probe, not file presence; on Vercel the function runtime cannot execute the binary, so the port engine runs and `GET /api/demo` returns real measured decisions (verified in production: collision veto then passes with the same risk values as the native guard); (2) `demo/Dockerfile` runs the native simulator behind the Node bridge for self-hosting. `scripts/browser-server-target.mjs` verifies the visitor journey end to end: REPLAY by default, switch to the server target, run `collision`, get a real veto, toggle CPU stress. The engine is always named and never called QNX.
- **Every displayed figure is traceable — PASS.** Host benchmark numbers come from `bench/results.json` (native C harness, `CLOCK_MONOTONIC`); QNX numbers come from `bench/results-qnx.json` and `bench/results-qnx-sched.json`, produced by the same C harness running on the booted QNX target with `ClockCycles()`. Each file names its target, clock, workload and source. Replay numbers are labelled fixture data. Missing partition measurements display `pending`, not zero.
- **Stress and scheduling — PASS on the QNX target.** `parry_sched_stress` implements the QNX 8.0-supported alternative: a `SCHED_SPORADIC` guard at priority 60 (100 µs budget, 1 ms replenishment) against an `SCHED_RR` priority-1 hog. The target confirmed at runtime that it applied `SCHED_SPORADIC` (the resource manager logs the policy it set), and the stress run produced 10,000 real `ClockCycles()` samples: p50 9.3 µs, p99 37.2 µs, p99.9 89.3 µs, max 1.50 ms. Actual APS evidence remains impossible on QNX 8.0, and no APS claim is made.
- **Real 3D scene — PASS.** Blender exported `assets/a5-machine-line.glb` with 31 meshes and 6 materials. React Three Fiber renders it with scroll scrub; the Cycles poster is the failure fallback.
- **Always-on motion — PASS in source.** The motion-lint test forbids reduced-motion CSS/JS branches. The scene pauses offscreen/hidden as required; it does not disable motion for preference queries.
- **Veto beat and flood debounce — PASS.** Limit/veto triggers the gate beat; console beats are debounced to two seconds while evidence selection still updates.
- **Row-to-drawer and reverse close motion — PASS.** Desktop uses the selected row and final drawer rectangles with WAAPI. Close reverses the geometry; mobile uses the bottom-sheet transition.
- **Keyboard console — PASS.** Live Playwright checks cover arrow selection, Enter, Escape, evidence focus return, scenario start/stop and Space stress toggles. A close-animation focus-stealing bug was found and fixed.
- **Routes and deep-links — PASS.** Landing, console, benchmarks and docs build and load directly. `/console?d=<seq>` restores evidence; 404 and error routes exist.
- **360px layout and mobile sheet — PASS.** Browser checks verify no horizontal overflow and a focusable mobile evidence dialog.
- **Status and offline motion — PASS.** Connection states are distinct; reconnecting/offline strips enter with an 8px transition and replay remains clearly labelled.
- **Scenario completion feedback — PASS.** Native completion/stop events feed an animated SCENARIO tag; the decision feed retains results already produced.
- **Benchmark transparency — PASS.** The host and QNX artifacts each identify workload, clock, design budget and scenario counts. `/benchmarks` refuses to invent figures for any target that has not been measured.
- **Docs and codelab — PASS.** `codelab/README.md` has the required title and target workflow. `/docs` exposes build/run, API, integration, benchmark and codelab content.
- **MIT licence — PASS.** `LICENSE` is present.
- **Demo under three minutes — PASS.** The final film is 154 seconds and public at https://youtu.be/KjAqP_Woa80. The recorder script and production notes stay committed and reproducible.
- **Production build — PASS.** Next.js typecheck and optimized production build succeed for all four pages and three API routes.
- **Secret hygiene — PASS.** `.env` and credential patterns are ignored; `.env.example` remains trackable. No secret values are printed or committed intentionally.

## Verification evidence

- 25 Vitest tests, including the native-vs-TypeScript guard parity suite and the hosted live-target suite.
- 57 native C tests, plus the same suites rebuilt and run with ASan/UBSan.
- 3 Python model tests.
- 15 replay/desktop/mobile Playwright checks.
- 10 live keyboard/control Playwright checks.
- 8 visitor-journey Playwright checks for the hosted server target (REPLAY default → server target → collision veto → CPU stress).
- Actual TCP telemetry and control through simulator → bridge → Next.js → browser.
- Actual native Linux guard/model benchmark with 10,000 samples and all four scenarios.
- Actual 10,000-sample host scheduling stress artifact, explicitly labelled best-effort Linux rather than QNX/APS.
- Actual Blender GLB, poster, editable `.blend`, and social card; full rebuild plus a 38-object source audit passed.
- The final 154-second film was produced, published to YouTube and left out of the repository per user instruction; the recorder script and production notes remain for a redo.

## Submission state

1. The licensed SDP install, the qcc build, the QNX boot, the devctl run, the target telemetry and the `parry_sched_stress` run all executed in the licensed-SDP CI workflow. The measurements are committed in `bench/`.
2. The QNX benchmark entries are measured target results (`bench/results-qnx.json`, `bench/results-qnx-sched.json`), published on `/benchmarks`.
3. The APS contradiction is resolved by stating the limitation: QNX OS 8.0 has no adaptive partitioning, and the repository makes no APS claim.
4. The demo video is recorded and published: https://youtu.be/KjAqP_Woa80 (2:34, public).
5. The public YouTube URL is in `SUBMISSION.md` and `README.md`.

The web, host-native and QNX-target deliverables are implemented and verified. The only remaining step is submitting the form.
