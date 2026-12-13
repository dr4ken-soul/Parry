# Parry documentation, configuration, and evidence audit

## Scope and method

- Repository inspected: `/root/Parry`.
- `git ls-files` was used to enumerate tracked files and check the assigned Markdown, project-instruction, configuration, JSON, JSONL, text/runbook, Makefile, and log types.
- **37 unique paths were read:** 32 tracked project files, two explicitly requested untracked demo documents, and three supporting local logs.
- No tracked `*.log` file exists: `.gitignore:19` ignores `*.log`. The three logs below were read as supporting local evidence and are identified as untracked.
- JSON and JSONL parsed successfully. Benchmark values below are artifact values, not newly rerun measurements. No repository file was modified.

## Every path read

### Tracked files (32)

1. `/root/Parry/.env.example`
2. `/root/Parry/.github/workflows/qnx-build.yml`
3. `/root/Parry/.gitignore`
4. `/root/Parry/APP_BLUEPRINT.md`
5. `/root/Parry/AUDIT.md`
6. `/root/Parry/BUILD_GUIDE.md`
7. `/root/Parry/CLAUDE.md`
8. `/root/Parry/DEMO.md`
9. `/root/Parry/FRONTEND_SPEC.md`
10. `/root/Parry/GATE_DECISIONS.md`
11. `/root/Parry/LICENSE`
12. `/root/Parry/README.md`
13. `/root/Parry/SUBMISSION.md`
14. `/root/Parry/artifacts/browser-smoke.json`
15. `/root/Parry/artifacts/sched-stress-host.json`
16. `/root/Parry/bench/results-qnx-sched.json`
17. `/root/Parry/bench/results-qnx.json`
18. `/root/Parry/bench/results.json`
19. `/root/Parry/codelab/README.md`
20. `/root/Parry/demo/Dockerfile`
21. `/root/Parry/fixtures/sample-run.jsonl`
22. `/root/Parry/model/training.json`
23. `/root/Parry/next.config.ts`
24. `/root/Parry/package-lock.json` (all 3,893 lines)
25. `/root/Parry/package.json`
26. `/root/Parry/postcss.config.mjs`
27. `/root/Parry/qnx/Makefile`
28. `/root/Parry/qnx/build/RUNBOOK.txt`
29. `/root/Parry/qnx/build/qnx-x86_64.mk`
30. `/root/Parry/tsconfig.json`
31. `/root/Parry/vercel.json`
32. `/root/Parry/vitest.config.ts`

### Explicitly requested, untracked demo documents (2)

33. `/root/Parry/demo-video/src/narration.md`
34. `/root/Parry/demo-video/STORYBOARD.md`

### Supporting local, untracked logs (3)

35. `/root/Parry/artifacts/qnx-target-console.log`
36. `/root/Parry/artifacts/native-bench.log`
37. `/root/Parry/blender/build.log`

## Product and verification claims found

- **Core product:** Parry is described as a device-class, transparent motion-safety guard for QNX 8.0, attached at `/dev/parry` between a three-joint robot controller and its actuator/backend. A fixed **12→8→4 MLP**, trained offline in NumPy and exported to C, predicts per-joint overshoot and collision risk without a target ML runtime.
- **Decision contract:** `pass` forwards original bytes byte-for-byte; `limit` forwards the exact clamped vector and reports it; `veto` forwards zero bytes. Reasons are `joint_limit`, `velocity`, `collision`, `workspace`, and `payload`; malformed/non-finite commands are claimed to fail closed. Decisions include reason and measured latency.
- **Timing claim:** **100 µs / 100,000 ns is a design budget, not a guarantee, formal WCET proof, or safety certification.** The central pitch is “why real-time, not just AI”: inspectable decisions plus timing evaluated under load.
- **QNX mechanisms claimed:** `resmgr_attach`, `iofunc`, `io_write`, `devctl`, `slog2`, `ClockCycles()`, qcc for `gcc_ntox86_64`, QEMU x86_64, and `SCHED_SPORADIC` at priority 60. The scheduling stress configuration is a 100,000 ns initial budget in a 1,000,000 ns replenishment period against a priority-1 `SCHED_RR` hog. QNX OS 8.0 is repeatedly and correctly said **not to support adaptive partitioning**; SDP 8.0 uses **io-sock**, not io-pkt.
- **Transport/product surface:** target or host publisher → TCP 9700 → Node bridge on 8787 → SSE/Next.js; control returns over TCP 9701. Routes are `/`, `/console`, `/benchmarks`, and `/docs`. The console includes decision feed, evidence drawer/mobile sheet, histogram, scheduling/partition display, and four scenarios.
- **Live versus replay:** the fixture is explicitly `REPLAY`, `fixture_only: true`, dated **2026-12-09**, and is not target telemetry. Host loopback is not QNX. The public server target uses native C when executable or a TypeScript port claimed decision-for-decision identical by parity tests, names the active engine, and says it is **not a QNX target**. The Docker target is labelled `host-simulator`.
- **Scenarios:** `baseline_safe`, `joint_limit`, `collision`, and `cpu_stress`; expected 200-sample outcomes are respectively 200 pass, 180 pass/20 limit, 180 pass/20 veto, and 200 pass with stress active.
- **QNX proof claimed:** a booted target reports `QNX noname 8.0.0 ... x86pc x86_64`; `/dev/parry` is a character device; the devctl client reports `raw passthrough, safe pass, exact limit, veto, stats: PASS`; all four scenarios ran on target. The local target log supports these specific statements, subject to the caveats below.
- **Frontend/assets:** real Blender→GLB→React Three Fiber scene, poster fallback, keyboard/mobile support to 360 px, always-on motion with no reduced-motion branch, and a giant-wordmark footer. README claims 31 meshes, six materials, three lights, three labels, one orthographic camera, and a 1920×1080 Cycles render at 128 samples.
- **Verification claims:** README lists 25 Vitest tests, 57 native C tests, three Python model tests, and 25 Playwright checks. AUDIT separately lists 15 replay/desktop/mobile, 10 live keyboard/control, and eight hosted visitor-journey Playwright checks (33 total). The committed `artifacts/browser-smoke.json` itself contains **19 checks, all passing**; these counts are not reconciled by suite/run ID.
- **Submission:** intended category is **Robotics & Medical**, with Best Codelab/Tutorial and Best Use of QNX-Specific Technologies prize entries. Public repo and live demo URLs are supplied; a public YouTube URL is still absent. Source and original documentation are MIT licensed.
- **Locked web stack:** Next 16.5.1, React/React DOM 19.3.1, Three 0.187.0, R3F 9.8.2, Drei 10.7.9, Tailwind 4.3.5, TypeScript 7.0.2, Vitest 5.1.2, and Playwright 1.65.2.

## Exact QNX figures

### Normal guard/model run — `bench/results-qnx.json`

Metadata: generated **2026-12-12T03:31:51Z**; target `qnx-8.0-qemu-x86_64`; source `actual-qnx-run`; workload `qnx/parry/guard.c+qnx/model/model.c`; clock `ClockCycles`; design budget **100,000 ns**; 10,000 samples.

| Measurement | Samples | p50 | p99 | p99.9 | Max |
|---|---:|---:|---:|---:|---:|
| Guard | 10,000 | 9,835 ns (9.835 µs) | 17,194 ns (17.194 µs) | 66,060 ns (66.060 µs) | 1,528,413 ns (1.528413 ms) |
| Model forward | 10,000 | 7,038 ns (7.038 µs) | 10,647 ns (10.647 µs) | 32,533 ns (32.533 µs) | 170,087 ns (170.087 µs) |

Published rounding in README/SUBMISSION/codelab/narration is correct: **p50 9.8 µs, p99 17.2 µs, p99.9 66.1 µs, max 1.53 ms**.

| Scenario | Samples | p50 ns | p99 ns | p99.9 ns | Max ns | Verdicts / stress |
|---|---:|---:|---:|---:|---:|---|
| `baseline_safe` | 200 | 9,745 | 12,772 | 36,092 | 36,092 | 200 pass / 0 limit / 0 veto; false |
| `joint_limit` | 200 | 9,745 | 32,533 | 55,863 | 55,863 | 180 / 20 / 0; false |
| `collision` | 200 | 9,735 | 16,622 | 21,946 | 21,946 | 180 / 0 / 20; false |
| `cpu_stress` | 200 | 9,664 | 25,275 | 68,686 | 68,686 | 200 / 0 / 0; true |

### Dedicated QNX scheduling run — `bench/results-qnx-sched.json`

Metadata: target `qnx-8.0-qemu-x86_64`; source `actual-qnx-sched-stress-run`; strategy `priority-scheduling-not-aps`; workload `qnx/parry/guard.c+qnx/model/model.c`; clock `ClockCycles`; guard `SCHED_SPORADIC`, priority **60**, budget **100,000 ns**, period **1,000,000 ns**; hog `SCHED_RR`, priority **1**. This file has **no generated timestamp**.

| Samples | p50 | p99 | p99.9 | Max |
|---:|---:|---:|---:|---:|
| 10,000 | 9,323 ns (9.323 µs) | 37,205 ns (37.205 µs) | 89,329 ns (89.329 µs) | 1,503,489 ns (1.503489 ms) |

Published rounding is correct: **p50 9.3 µs, p99 37.2 µs, p99.9 89.3 µs, max 1.50 ms**. The normal and scheduling runs both have max outliers above the 100 µs design budget.

### Additional values in local `artifacts/qnx-target-console.log`

The target's three emitted simulator decisions are separate from the 10,000-sample benchmark:

| Seq | Decision / reason | Risk | Latency |
|---:|---|---:|---:|
| 1 | veto / `collision` | 0 | 152,893 ns |
| 2 | pass / null | 0.138339310884 | 1,080,290 ns |
| 3 | pass / null | 0.138339787722 | 29,766 ns |

Its three-sample latency event records **p50 152,893 ns, p99 1,080,290 ns, p99.9 1,080,290 ns, max 1,080,290 ns, n=3**. These must not be substituted for the 10,000-sample QNX benchmark.

## Exact host figures

### Current committed Linux baseline — `bench/results.json`

Metadata: generated **2026-12-10T10:39:17Z**; target `linux-baseline`; source `actual-host-run`; workload `qnx/parry/guard.c+qnx/model/model.c`; clock `CLOCK_MONOTONIC`; design budget **100,000 ns**; 10,000 samples. This is not QNX evidence.

| Measurement | Samples | p50 | p99 | p99.9 | Max |
|---|---:|---:|---:|---:|---:|
| Guard | 10,000 | 230 ns (0.230 µs) | 301 ns (0.301 µs) | 350 ns (0.350 µs) | 17,427 ns (17.427 µs) |
| Model forward | 10,000 | 160 ns (0.160 µs) | 210 ns (0.210 µs) | 271 ns (0.271 µs) | 6,619 ns (6.619 µs) |

| Scenario | Samples | p50 ns | p99 ns | p99.9 ns | Max ns | Verdicts / stress |
|---|---:|---:|---:|---:|---:|---|
| `baseline_safe` | 200 | 230 | 291 | 620 | 620 | 200 pass / 0 limit / 0 veto; false |
| `joint_limit` | 200 | 230 | 251 | 300 | 300 | 180 / 20 / 0; false |
| `collision` | 200 | 230 | 270 | 290 | 290 | 180 / 0 / 20; false |
| `cpu_stress` | 200 | 230 | 330 | 341 | 341 | 200 / 0 / 0; true |

### Host scheduling run — `artifacts/sched-stress-host.json`

Metadata: target `linux-baseline`; source `actual-host-sched-stress-run`; strategy `priority-scheduling-not-aps`; clock `CLOCK_MONOTONIC`; guard policy `host-best-effort`, priority 0; hog `nice-19`, priority 1; budget and period are null; 10,000 samples.

| p50 | p99 | p99.9 | Max |
|---:|---:|---:|---:|
| 350 ns (0.350 µs) | 421 ns (0.421 µs) | 5,979 ns (5.979 µs) | 26,630 ns (26.630 µs) |

### Older local host log — `artifacts/native-bench.log`

This is a different, older run generated **2026-12-10T03:09:51Z**, not the current `bench/results.json` run. It contains no `model_forward` object.

| Measurement | Samples | p50 ns | p99 ns | p99.9 ns | Max ns |
|---|---:|---:|---:|---:|---:|
| Guard | 10,000 | 230 | 331 | 411 | 21,902 |
| `baseline_safe` | 200 | 231 | 330 | 460 | 460 |
| `joint_limit` | 200 | 231 | 261 | 290 | 290 |
| `collision` | 200 | 231 | 321 | 7,431 | 7,431 |
| `cpu_stress` | 200 | 271 | 401 | 431 | 431 |

The older log and current JSON must not be interchanged: current overall p99/p99.9/max are **301/350/17,427 ns**, versus **331/411/21,902 ns** in the log.

## Other exact data points

- `model/training.json`: 4,096 samples, 1,200 epochs, seed 7, learning rate 0.01, initial MSE 0.5458728168352334, final MSE 0.0021625191107408643. The file correctly says this is training loss, not latency or certification.
- `fixtures/sample-run.jsonl`: 13 valid JSONL records (one replay header plus 12 decisions), run date 2026-12-09; four pass, four limit, four veto. Its synthetic latency fields range from 38,000 to 73,500 ns and are explicitly not measured target telemetry.
- Local Blender log: export completed, 128/128 render samples completed, and total save/render time reported as **02:42.30**. It also begins with a Draco-library unavailable error even though glTF export subsequently finishes.
- Current ignored `artifacts/parry-demo.mp4`: ffprobe reports **94.480000 seconds**, 3,239,916 bytes. It is untracked. `demo-video/out/parry-demo.mp4` does not exist.

## Discrepancies in `demo-video/src/narration.md` and `demo-video/STORYBOARD.md`

### Evidence and numerical issues

1. **“Over ten thousand samples” is inaccurate.** Narration S6 line 41 and STORYBOARD S6 voice-over lines 188–191 say “over ten thousand”; both QNX artifacts contain **exactly 10,000** guard samples. Say “10,000 samples” or “over 10,000 decisions” only if a different, sourced population is meant.
2. **Runtime is internally inconsistent.** STORYBOARD line 3 and lines 282–283 target **2:32 (152 s)**, but every scene ends at **02:30 (150 s)**, matching narration S8. No scene or tail accounts for the extra two seconds.
3. **The narration timing sheet does not match either script.** Using the same whitespace/punctuation word-count method, `narration.md` contains **258 spoken words**, STORYBOARD voice-overs contain **251**, while STORYBOARD claims approximately **265**. At the actual 150 s timeline this is about **103.2 wpm** and **100.4 wpm**, respectively, not 105 wpm. Sheet versus STORYBOARD counts are: S1 18/17, S2 27/24, S3 24/23, S4 33/32, S5 21/19, S6 49/47, S7 58/59, S8 35/30.
4. **The required host comparison and scheduling-stress proof are missing.** `CLAUDE.md:124-126` requires a live veto, QNX histogram, **Linux baseline comparison**, and a **priority-isolation stress run**. STORYBOARD shows the veto and normal QNX run, but no host benchmark and no measured scheduling-stress result; S7 only talks about scheduling. If included, the sourced figures are host guard **230/301/350/17,427 ns** and QNX scheduling **9,323/37,205/89,329/1,503,489 ns** (p50/p99/p99.9/max).
5. **S4/S5 live-proof labels do not identify the host.** The capture is explicitly the native C simulator through the real bridge, i.e. host proof. “Live target. Native C guard.” is not enough to prevent confusion with the following QNX scene. Preserve the actual `host-simulator`/`SERVER LIVE, not a QNX target` label, as required by STORYBOARD's own honesty rules and the product docs.
6. **The “committed target console” claim is false in Git.** STORYBOARD S6 lines 173–176 calls `artifacts/qnx-target-console.log` committed. The file exists locally and its benchmark JSON matches the committed artifacts, but it is **untracked and ignored**. The same incorrect “committed” claim appears in README, AUDIT, SUBMISSION, and codelab.
7. **Referenced production evidence/deliverable is absent.** STORYBOARD line 6 points to `demo-video/PRODUCTION-SUMMARY.md`, which does not exist, and line 3 names `demo-video/out/parry-demo.mp4`, which does not exist. Thus the stated final gates cannot be verified from that deliverable.
8. **The target log itself contains a conflicting schedule line.** STORYBOARD S6 plans to show unmodified log text. That log line 52 says `budget=100ms period=1000ms`, whereas the JSON and all specifications say **100,000 ns = 100 µs** and **1,000,000 ns = 1 ms**. This must be explained/corrected at source rather than silently presenting contradictory units. The log also records network-start failures and an sshd memory fault, so it is not clean evidence of target networking.

### Product/specification conflicts

9. **Measured/model values are set to count up.** STORYBOARD S4 lines 130–134 animates the risk value over 22 frames. `FRONTEND_SPEC.md:305-307` permits count-up only for the run clock and live event counters; other numerals must render final values on arrival.
10. **The closing mark violates the brand rule.** STORYBOARD S8 lines 228–235 builds a Parry mark from strokes. `CLAUDE.md:60-66` and the frontend docs prohibit inventing, tracing, drawing, generating, or approximating a mark; the supplied `assets/parry-logo.png` must be used unchanged.
11. **Flash/zoom directions conflict with the motion constraints.** S1's vertical flash, S4's two-frame veto flash, and S6's two-frame PASS flash sit uneasily with `FRONTEND_SPEC.md:378-383` and `:439-442`, which require no flashing; S2/S4/S8 push-ins and the S4 “ui-focus-zoom” conflict with the stated no-zoom-effect mitigation. S1 line 60 also says `1px opacity`, which is an invalid opacity unit (presumably 1% or fully transparent was intended).
12. **Design-token drift:** STORYBOARD line 27 specifies muted `#74838D`; `FRONTEND_SPEC.md:130` defines `--ink-muted: #6D7A84`. If the storyboard intentionally follows current `app/globals.css`, the two source-of-truth documents need reconciliation.
13. **Minor VO drift:** narration S1 says “reads each one,” while STORYBOARD S1 says “reads every one of them.” This is not a factual problem, but it undermines the claimed single locked narration/timing sheet.

### What is correct in the demo documents

- Normal QNX **9.8 µs p50, 17.2 µs p99, 1.53 ms max**, target `qnx-8.0-qemu-x86_64`, `ClockCycles`, and date 2026-12-12 all match the artifact after rounding.
- The 100 µs figure is called a **design budget**, not a guarantee/certification; priority 60, `SCHED_SPORADIC`, no adaptive partitioning, and “priority scheduling result” are consistent with the scheduling artifact.
- The pass/limit/veto explanations, exact clamp, byte-for-byte safe pass, reason reporting, and native-host capture description agree with the core product contract. The normal QNX figures are not attributed to the host.

## Other cross-document and evidence discrepancies

1. **Unsupported stress figure:** `APP_BLUEPRINT.md:308` claims QNX stress **p99 86.5 µs**. `bench/results-qnx-sched.json` records **37,205 ns = 37.205 µs**, published elsewhere as 37.2 µs. No read artifact supports 86.5 µs.
2. **Overbroad “inside budget” claims:** `CLAUDE.md:13-15` says added latency is kept inside 100 µs; `SUBMISSION.md:135-136` says the run proves the path cannot be starved and stays inside budget; APP acceptance language similarly says timing stays within budget. Both QNX max outliers (**1.528413 ms** normal and **1.503489 ms** stress) exceed 100 µs. The accurate claim is percentile-specific performance against a design budget, with outliers disclosed—not a guarantee or formal starvation/WCET proof.
3. **Stale QNX status contradictions:** README says the target is built/run at lines 11–13 and 154–181, but lines 235, 275, 285, 289, and 314 still describe setup/build/run as pending. `AUDIT.md:7` says QNX is installed and verified, while lines 52–59 again list installation/build/run as remaining and say the repo must not be called target-verified. `FRONTEND_SPEC.md:512-513` still calls the first host harness run open, and `APP_BLUEPRINT.md:319-324` still lists build approval as blocking despite its implemented header.
4. **Audit date/status drift:** `AUDIT.md` is headed “Audited: 2026-12-10” but contains 2026-12-12 target results and later status. Its line 9 says a real 106.4 s MP4 exists, line 48 says that recording was removed, and line 32 defers the final MP4. The currently present ignored MP4 is **94.48 s**, not 106.4 s; no public YouTube URL or storyboard output MP4 exists.
5. **Submission state conflict:** `APP_BLUEPRINT.md:301` marks “Demo video + submission” as “submitted,” while its header, README, AUDIT, DEMO, and SUBMISSION all leave the video/upload/account-owner action open.
6. **Incorrect scenario outcome wording:** `codelab/README.md:374` tells the reader to run `collision` **or `joint_limit`** and watch the veto. `joint_limit` produces **20 limit, zero veto** in both host and QNX artifacts; only collision produces the described veto.
7. **Legacy APS requirements remain:** `BUILD_GUIDE.md:103-106` still requires another partition and APS stats; `APP_BLUEPRINT.md:224` calls the panel “aps budget/usage”; `CLAUDE.md:163-166` includes an adaptive-partitioning demo in a no-substitution requirement. These conflict with the repeated, correct QNX 8.0 no-APS position and should be replaced by sporadic/priority language.
8. **Reduced-motion contradiction:** `CLAUDE.md:41-44` mandates no reduced-motion branch, but lines 127–129 call reduced-motion accessibility equivalents required. The latter conflicts with the recorded always-on directive and the rest of the specifications.
9. **Benchmark source-of-truth drift:** `README.md:46`, `APP_BLUEPRINT.md:194-199`, `FRONTEND_SPEC.md:309-314`, and `BUILD_GUIDE.md:85-86` describe `/benchmarks` as reading only `bench/results.json`, which is host-only, while also promising QNX-versus-Linux display. Elsewhere the docs correctly name all three files. The documented data flow cannot produce the claimed QNX table from the single host file as written.
10. **Target log is not clean network evidence:** `artifacts/qnx-target-console.log:24-29` records `if_up: tries exhausted`, missing `vtnet0`, `no valid interfaces found`, and `Memory fault (core dumped)` after starting sshd. Its line 45 also labels the simulator status `host-simulator` even though it is printed inside the QNX target sequence. The log supports local target benchmark/devctl execution, but not a successful QNX TCP/hostfwd/SSH chain.
11. **CI success is not fail-closed target proof:** `.github/workflows/qnx-build.yml:98-112` sets `continue-on-error: true` on both image creation and target boot/measurement. A green workflow job alone therefore does not prove those steps succeeded; the uploaded target artifacts must be inspected, contrary to any unqualified “CI passed means QNX verified” interpretation.
12. **Node version documentation is incompatible with the lockfile:** `package.json` and the guides say Node **20+**, and Next 16.5.1 requires Node **>=20.9.0**, but locked Vitest 5.1.2 requires **^22.12.0 || ^24.0.0 || >=26.0.0** (`package-lock.json:3765-3767`). A generic Node 20 setup cannot support the full documented verification command set.
13. **Verification counts are not traceable to one manifest:** README's 25 Playwright checks, AUDIT's 15+10+8 checks, and the committed browser-smoke artifact's 19 checks may be different suites/runs, but no run IDs or mapping is given. They should not be summed or compared as if they were the same artifact.
14. **Installer-input wording differs:** README/codelab describe four required automated-install inputs including `QNX_QSC_SHA256`, while `.env.example` calls SHA-256 optional and supplies/prefers published MD5; the workflow uses MD5 directly. The docs should present these as alternatives rather than simultaneously “required” and optional.
15. **Evidence references repeatedly say “committed” when Git disagrees:** besides STORYBOARD, see `README.md:181`, `AUDIT.md:14`, `SUBMISSION.md:73-74`, and `codelab/README.md:328,396`. `artifacts/qnx-target-console.log` is present locally but absent from `git ls-files` because `*.log` is ignored.

## Bottom line

The committed QNX and host JSON artifacts are internally consistent with the principal rounded figures in README, SUBMISSION, codelab, and narration. The main numerical exception is APP_BLUEPRINT's unsupported **86.5 µs** stress p99, and the main demo factual error is **“over ten thousand”** versus exactly 10,000. The larger release risks are stale/contradictory completion claims, overbroad budget guarantees, an untracked file repeatedly called committed, missing host/stress evidence in the film plan, the storyboard's fabricated-logo and count-up directions, and the absent final storyboard MP4/production summary.
