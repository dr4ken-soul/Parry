# Parry native / QNX / demo-evidence audit

Audit date: 2026-12-13  
Repository: `/root/Parry`  
Audited HEAD: `75480c802d02a8d05474be16ba4ceae932a9082b`

## Scope and completeness

Enumerated the assigned tracked set with:

```bash
git -C /root/Parry ls-files -- qnx bridge scripts model tests .github
```

Read **67/67 assigned tracked files completely**: `qnx` 38, `bridge` 6, `scripts` 12, `model` 3, `tests` 7, `.github` 1. Also read 21 tracked native build/run/evidence documents and support files (`Makefile`/runbook and workflow are in the 67; supplements included `bench/*`, `demo/*`, `.env.example`, `.gitignore`, `package.json`, `lib/native-guard.ts`, `lib/server-live.ts`, `DEMO.md`, `README.md`, `BUILD_GUIDE.md`, `SUBMISSION.md`, `AUDIT.md`, and `GATE_DECISIONS.md`). Read the untracked demo narration, storyboard, direction notes, capture driver, capture metadata/error files and VO lineup, plus the ignored local QNX console log. Inspected the two tracked native executables with `file`; both are Linux x86-64, not QNX binaries.

No repository file was modified. Final `git status --short` remained only the pre-existing `?? demo-video/`; tracked and staged diffs were empty. The only requested output file is this audit.

## Bottom line

- **There is genuine QNX execution evidence, not merely host data relabelled as QNX.** GitHub Actions run [48924876529](https://github.com/dr4ken-soul/Parry/actions/runs/48924876529) completed the qcc build, image build and target run successfully. I downloaded its `parry-qnx-target-results` artifact. The console boots `QNX noname 8.0.0 ... x86pc x86_64`, reaches `PARRY_TARGET_END`, reports `/dev/parry`, applies `SCHED_SPORADIC`, and prints the devctl PASS line. Its two JSON payloads exactly equal the committed `bench/results-qnx.json` and `bench/results-qnx-sched.json`. The downloaded console and the ignored local console have identical SHA-256 `9e075297b636a621a076705dbfff2617738e2ea1810717a10b0a27206ab4d9db`.
- **The interactive recorder and public/server demos are host executions.** `scripts/record-demo.mjs` and `demo-video/src/capture-app.mjs` launch `qnx/build/host/parry_sim`, Node and Next.js. The Docker/self-hosted path is also explicitly a host simulator. The Vercel fallback is TypeScript. None is a QNX target and none exercises `/dev/parry`.
- **The QNX 8.0 APS wording is mostly responsible and correct:** no APS claim; use sporadic/priority scheduling. The remaining problems are absolute real-time language, stale APS/pending text, and synthetic partition figures on the TypeScript server path.
- **The current QNX percentile claims match the CI console, but they are observations from one QEMU run, not WCET or a 100 µs guarantee.** Both reported maxima are about 1.5 ms, roughly 15 times the design budget.
- **The demo cannot yet be called final or fully repository-backed.** `artifacts/qnx-target-console.log` is ignored and untracked despite repeated “committed” claims; the entire `demo-video/` tree is untracked; no `demo-video/out/parry-demo.mp4` exists. Several narration lines need qualification and three generated VO scenes overrun their storyboard boundaries.

## 1. What actually runs where

| Component | Host | QNX 8.0 target | Evidence / limitation |
|---|---:|---:|---|
| `qnx/parry/guard.c`, `qnx/model/*`, `qnx/sim/*`, JSONL/control/network, timing | Yes | Yes | Portable C. Host uses `CLOCK_MONOTONIC`; QNX uses `ClockCycles()` (`qnx/parry/timing.c:15-30`). |
| `parry_sim` | Yes | Yes | Calls `parry_guard_evaluate()` directly and advances an in-memory plant (`qnx/sim/sim.c:80-124`). It does **not** write through `/dev/parry`. |
| `parry_latency` | Yes | Yes | Same C harness; target/source/clock labels are compile-time selected. Actual QNX console corroborates the target run. |
| `parry_sched_stress` | Yes | Yes | QNX uses sporadic guard + RR hog; host attempts FIFO then explicitly falls back to best-effort (`qnx/bench/sched_stress.c:28-69`). |
| `/dev/parry` resource manager and devctl client | No | Yes | `qnx/parry/resmgr.c` and `qnx/tests/qnx_devctl_client.c` are `#ifndef __QNX__ #error`. The CI target test uses a regular-file byte-capture backend, not physical actuator hardware. |
| APS wrappers / `parry_aps_stress` | Stub / not built | Built, but APS returns `ENOSYS` without APS headers | QNX 8.0 has no APS evidence. The APS stress program exits 2 when partition creation is unavailable. |
| Node bridge / Next.js | Yes | No | Host infrastructure. TCP connection to a simulator does not make that simulator QNX. |
| Offline NumPy trainer | Yes | No | Generated weights and golden vectors run as plain C on target; no Python/ML runtime is needed there. |
| `runtime/parry_sim` and `bin/parry_sim-linux-x86_64` | Yes | No | Tracked ELF files are Linux x86-64 (dynamic and static respectively). |
| `lib/native-guard.ts` hosted fallback | Yes | No | A real TypeScript computation with native-parity tests, but not QNX and not equivalent timing/scheduling evidence. |

### Important path distinction

There are two different demonstrations:

1. **Device-path proof:** controller/client → `/dev/parry` → guard → regular-file backend. The QNX devctl client verifies raw passthrough, safe structured pass, exact limit, veto with zero forwarded bytes, and counters. This is genuine target evidence.
2. **Console proof:** host `parry_sim` → TCP → Node bridge → Next.js. The simulator evaluates the same portable guard directly and updates an in-memory plant. This is genuine host UI/transport evidence, but it does not prove the resource-manager path or QNX execution.

Narration and captions should keep those proofs separate rather than implying that the browser veto itself travelled through `/dev/parry` on QNX.

## 2. Guard contract and model claims that need correction

### High: malformed frames do not universally fail closed

`SUBMISSION.md:45` says “Non-finite or malformed commands fail closed.” The implementation only applies structured guarding when the payload size is exactly `sizeof(parry_command_frame)` **and** the magic matches (`qnx/parry/guard.c:237-250`). Every other payload is deliberately copied unchanged as raw data (`:252-258`). Thus a truncated structured frame, wrong magic, or malformed frame-sized header can be forwarded rather than rejected. Non-finite fields fail closed only after the exact size/magic gate.

Use wording such as: **“Structured Parry frames with the exact ABI size and magic are validated and fail closed on non-finite values; other writes are intentional raw passthrough.”** Do not say every arbitrary/malformed command is inspected or vetoed.

### Collision demo is deterministic guarding, not a learned-prediction demonstration

The collision scenario injects `obstacle_distance_m = 0.05` every tenth step (`qnx/sim/sim.c:100-102`). The guard checks that value before invoking the MLP (`qnx/parry/guard.c:138-142`), so the recorded veto has `risk: 0` and zeroed predictions. The real host and QNX consoles confirm this. The veto is real, but it does not demonstrate a learned collision inference.

### Model evidence is limited

- The trainer creates synthetic overshoot targets from a scripted PD rollout and a collision label directly from the randomly selected `unsafe`/obstacle-distance branch (`model/train.py:14-47`). It is not learned from physical robot or measured collision data.
- Training applies payload-dependent acceleration scaling (`model/train.py:39`), while runtime `parry_arm_step()` has no payload input or corresponding scaling (`qnx/sim/sim.c:20-36`). The learned plant is therefore not exactly the runtime plant.
- `model/training.json` reports training loss only, appropriately disclaiming benchmark/certification status. There is no held-out accuracy, false-negative, robustness, or safety validation. Golden vectors establish C/Python forward-pass agreement, not predictive correctness.
- `tests/guard-parity.test.ts` compares verdicts/reasons exactly but risk/applied values with `toBeCloseTo`, and does not compare timing, scheduling, partition data or device I/O. It should not be described as byte-for-byte or total runtime equivalence.

## 3. Performance evidence: what is supported

### Verified current records

| Run | p50 | p99 | p99.9 | max | Source actually checked |
|---|---:|---:|---:|---:|---|
| QNX guard, no dedicated hog | 9.835 µs | 17.194 µs | 66.060 µs | 1.528413 ms | CI console JSON = `bench/results-qnx.json` |
| QNX model forward only | 7.038 µs | 10.647 µs | 32.533 µs | 170.087 µs | Same QNX artifact, `model_forward` |
| QNX sporadic guard vs priority-1 RR hog | 9.323 µs | 37.205 µs | 89.329 µs | 1.503489 ms | CI console JSON = `bench/results-qnx-sched.json` |
| Committed Linux baseline | 0.230 µs | 0.301 µs | 0.350 µs | 17.427 µs | `bench/results.json` |

The QNX scenario counts also match the host: baseline 200 pass; joint-limit 180 pass/20 limit; collision 180 pass/20 veto; CPU-stress 200 pass with a real worker active. The benchmark computes nearest-rank percentiles from collected raw native samples in code.

### Limits of that evidence

- **100 µs is only a design budget.** Both QNX maxima exceed it by about 15×. A percentile below 100 µs does not establish that every decision meets it.
- **This is not WCET.** A maximum observed in 10,000 QEMU samples is not a worst-case execution-time proof. Replace `BUILD_GUIDE.md:75` “measured WCET” and similar implications with “measured latency distribution and observed maximum.”
- **QEMU/TCG measurements are target evidence, but not hardware timing or certification.** Keep the target label `qnx-8.0-qemu-x86_64` and avoid generalizing to a robot’s own processor.
- **Raw samples are not committed.** Independent recomputation from the repository is impossible; only summary JSON and console evidence are available. Tests validate labels, ordering and verdict parity, not provenance by themselves. The external CI artifact is what closes the provenance gap here.
- **Run-to-run variation is material.** The parent CI commit’s previous committed stress values included p99.9 138.576 µs, already over budget, whereas the current later run reports 89.329 µs. This reinforces that the figures are observations, not a guarantee.
- The isolated `cpu_stress` scenario in `parry_latency` starts a normal pthread hog; it is not the sporadic-scheduling experiment. Only `parry_sched_stress` configures the QNX guard/hog policies.

### Scheduling language to retain and to remove

Retain: **“QNX OS 8.0 does not provide adaptive partitioning; target evidence uses `SCHED_SPORADIC` at priority 60 with a 100 µs/1 ms budget/period against a priority-1 `SCHED_RR` hog; this is priority scheduling, not APS.”** `qnx/build/RUNBOOK.txt:52-55,83-90` states this well.

Revise absolute claims:

- `SUBMISSION.md:51-52` “physically cannot preempt the safety path” is too broad. Interrupts, kernel activity and other higher-priority work still exist. The experiment supports only that this priority-1 hog did not starve the measured guard.
- `SUBMISSION.md:134-136` “proving the safety path cannot be starved and stays inside its budget” is contradicted by the observed maxima. Use the measured percentiles and disclose the outliers.
- `SUBMISSION.md:14` and related “timing is bounded under load” wording should become “timing was measured under this specified load.” Sporadic scheduling bounds execution budget per replenishment period; it does not by itself prove an end-to-end latency deadline.
- The guard drops to sporadic low priority 20 after budget consumption, still above the hog’s priority 1. With no competing workload near priorities 20/60, this is a useful priority demonstration but not a strong test of replenishment behavior or CPU isolation.
- `aps_stress.c:118-127` contains hard-coded `actual-qnx-aps-run` / `qnx-8.0-qemu-x86_64` output if it ever succeeds. It must never be shown as QNX 8.0 evidence; the runbook correctly says so. The older `BUILD_GUIDE.md:103-106` APS acceptance criterion should be removed, not merely contradicted elsewhere.

## 4. QNX evidence and CI gaps

### The “committed raw console” claim is false in the current Git tree

`README.md:180-181`, `SUBMISSION.md:73-74`, `AUDIT.md:14`, `DIRECTION-NOTES.md`, and storyboard S6 call `artifacts/qnx-target-console.log` committed. In fact:

```text
NOT_TRACKED artifacts/qnx-target-console.log
.gitignore:19:*.log  artifacts/qnx-target-console.log
```

There is no Git history for that path. The local file is genuine and byte-identical to the CI artifact, but a fresh clone/video renderer will not have it. Either force-add an intentional evidence exception for this exact log, or change the storyboard/docs to reference the Actions artifact and run URL. Do not say “committed” until it is tracked.

### Latest run is good, but workflow success is not generally a sufficient target assertion

`.github/workflows/qnx-build.yml:98-112` marks both image and target-run steps `continue-on-error: true`. `scripts/qnx-target-run.sh` uses `set -uo pipefail` without `-e`, prints `PARRY_TARGET_RUN_DONE` unconditionally, and does not require `PARRY_TARGET_END`, the devctl PASS line, or valid JSON before exiting successfully. A green workflow can therefore conceal target failure. In the inspected run 48924876529 all three relevant steps genuinely succeeded and the console has all required markers, so this caveat does not invalidate that run.

Add a final non-continuing verification step that fails unless the console contains QNX 8.0 identity, start/end markers, devctl PASS, and parsed latency/scheduling JSON with expected target/source/clock fields. Uploading `qnx/build/qemu-target/*.json` currently yields no separate JSON files because the files remain in the guest `/tmp`; the actual artifact contained only `console.log`.

### Target networking was not demonstrated

The target console includes `if_up: tries exhausted`, `vtnet0 does not exist`, `no valid interfaces found`, and an sshd `Memory fault (core dumped)`. The boot continues and Parry’s non-network tests pass, but `parry_sim` is run for three decisions without `--listen`; the run script supplies no `hostfwd`. Therefore the repository demonstrates host TCP telemetry/control and QNX socket code compilation, **not an end-to-end QNX io-sock → host bridge → SSE flow**. Do not present that chain as target-verified until a working target network run is captured.

The same console’s resource-manager line says `budget=100ms period=1000ms`, while the configured values were 100 µs/1000 µs. HEAD has since corrected only this print string (`100us`/`1000us`); functional native code is unchanged since that CI commit. If the old log appears unmodified in S6, annotate the old unit typo or recapture so viewers are not told the budget was 100 ms.

## 5. Demo narration/storyboard claim audit

The operative files are untracked: `demo-video/src/narration.md`, `demo-video/STORYBOARD.md`, and `demo-video/src/capture-app.mjs`. The capture driver really does launch native host C → bridge → production Next.js, and all four existing capture error JSON files are empty. That supports a real host-console capture, not a QNX console capture.

| Scene / claim | Verdict and required wording |
|---|---|
| S1/S3: every command is read before actuator; device-class guard | Valid for exact structured Parry frames on the resource-manager path. Overbroad for arbitrary writes, which intentionally pass raw. The demonstrated backend is a capture file, not a real actuator. Say “structured Parry command frames” and avoid implying hardware deployment. |
| S2: “100 microseconds is the budget Parry holds itself to” | Must say **design budget** in the narration itself, not only 90 seconds later. The observed maxima exceed it. Suggested: “One hundred microseconds is the design budget I measure against; the observed outliers are reported too.” |
| S4: real console, native guard over bridge, collision veto | **Supported as host evidence.** `capture-app.mjs:45-52` launches the host simulator and real bridge/Next stack. It is not QNX and does not traverse `/dev/parry`. Caption “Live target. Native C guard” is insufficient beside a later QNX scene; use “HOST SIMULATOR · native C · not QNX” or keep an equally legible existing host label in frame. |
| S5: limit clamp and safe pass byte-for-byte | The exact clamp is supported. Byte-identical raw/safe pass is proven by the QNX devctl byte-capture client, but the browser pass row alone does not prove backend bytes. Show the devctl evidence for that sentence or say “pass leaves the structured command unchanged.” |
| S6: QNX p50 9.8 µs, p99 17.2 µs, max 1.53 ms | Rounded values match the CI-backed artifact. “Over ten thousand samples” is wrong: it is exactly 10,000. Say “Ten thousand samples” and name `ClockCycles`, not merely “the QNX clock.” Keep the max disclosure. |
| S6: “real committed target console output” | Currently false because `*.log` ignores it. Use the downloaded CI artifact with run ID/URL, or commit the log before recording. Deal with the old `100ms` print typo described above. |
| S7: QNX resource manager, attach/write/devctl, sporadic priority 60, no APS | Supported for the target resource manager started with `-s` and for the stress harness. It is not the scheduling configuration of the browser’s host simulator. Keep “priority scheduling, not APS” and do not convert it into a deadline/partition guarantee. |
| S8: “answers in microseconds” | Acceptable only as a typical/percentile summary, not a universal claim. Prefer “median target latency was 9.8 microseconds; the observed outliers are disclosed.” The raw target evidence is not fully “in the repository” until the console is tracked. |

### Production/readiness discrepancies

- Storyboard header targets **2:32**, but the eight scene durations total **150 seconds (2:30)** and S8 ends at 02:30.
- `audio/vo-lineup.json` reports S1 overrunning by **1.485 s**, S6 by **0.322 s**, and S7 by **0.453 s** (`fits_scene: false`). Actual scene WPM values range **130.7–164.7**, not the narration frontmatter’s 105 wpm. Re-time or re-record before final assembly.
- The narration file and generated S1 text differ (“each one” versus “every one of them”); lock one script source.
- No `demo-video/out/parry-demo.mp4` exists. Existing capture segments are not a completed final video.
- The tracked `scripts/record-demo.mjs` is a different, simpler host-only recorder. It does not capture the QNX target console/resource-manager evidence required by the new storyboard. The new `demo-video` capture/assembly flow must be tracked and made reproducible if that is the final plan.
- Documentation conflicts: `AUDIT.md:9` says a real 106.4-second MP4 exists, while `AUDIT.md:48` says it was removed and `DEMO.md`/`SUBMISSION.md` defer the final recording/upload. State one current status.

## 6. Bridge, control and displayed-data caveats

- **HTTP 202 is not target application acknowledgement.** `bridge/control.mjs:44-66` resolves after `socket.end()` flushes bytes; it does not read the native `{ok:true}` response or observe the scenario state. `bridge/server.mjs:299-308` then returns 202. README wording “only when the target accepts them” should become “only after the command is written to the control socket.” Scenario state/telemetry is the actual confirmation.
- `scripts/demo-target-check.sh` printed `veto=present` in this audit, but line 50 merely prints `veto=not-yet` when absent and line 52 still prints `DEMO_TARGET_E2E=PASS`. Make the veto grep a mandatory assertion before claiming the script verifies a veto.
- Native C telemetry reports `partition.cpu_pct = 0` because no APS measurement exists; the 100 µs value is the design constant. The TypeScript server fallback instead hard-codes `cpu_pct: 18.4` (`lib/server-live.ts:165`) and synthesizes `guard_pct: 18.4`, `sim_pct: 42.8`, and a time-varying hog percentage (`:182-189`). These are not measurements. Replace them with `pending`/null or explicitly labelled synthetic display data; otherwise they conflict with the “every displayed figure is traceable” rule.
- The bridge labels TCP connection establishment as LIVE before validating target identity. Target labels come from simulator-controlled status/configuration, so the visible label is necessary context, not cryptographic provenance.

## 7. Demonstrable terminal flows and actual audit results

### Host-native checks (executed successfully)

Using the already-built binaries to preserve the read-only repository:

```bash
cd /root/Parry
for test in qnx/build/host/tests/test_*; do "$test"; done
```

Result: all seven suites passed, **57 native checks** (9 control, 9 guard, 5 JSONL, 11 model, 4 network, 7 sim, 12 timing). Canonical rebuild equivalent: `make -C qnx test-host`.

```bash
./qnx/build/host/parry_sim --scenario collision --steps 3 --period-ms 0 \
  --target-label host-simulator
```

Produced a host-labelled status, collision veto with zero risk/zero predictions, then two passes and a latency summary. This demonstrates deterministic guard behavior, not a learned collision veto or QNX execution.

```bash
./qnx/build/host/parry_latency --samples 10000 --scenario-steps 200
```

Succeeded. Fresh host results: p50 230 ns, p99 240 ns, p99.9 320 ns, max 13.921 µs; all expected scenario counts matched. These are new host observations only and were not written over tracked evidence.

```bash
./qnx/build/host/parry_sched_stress --samples 100
```

Correctly printed `host RT priority unavailable ... host-best-effort`, then emitted a Linux/`CLOCK_MONOTONIC` result with null guard budget/period. This is not QNX scheduling evidence.

```bash
scripts/demo-target-check.sh
```

Actual run: `mode=LIVE`, `target_label=host-simulator`, SSE label OK, control HTTP 202, 42 decision events, `veto=present`, and `DEMO_TARGET_E2E=PASS`. The missing-veto assertion bug remains as noted above.

```bash
npm test
PYTHONDONTWRITEBYTECODE=1 python3 -m unittest discover -s model/tests -p 'test_*.py'
```

Final uncontended results: **36/36 Vitest tests passed across 7 files** and **3/3 Python tests passed**. A first contended full Vitest invocation hit the 10-second `server-live` setup timeout; that suite passed 2/2 in isolation and the immediate full rerun passed 36/36. The README’s “25 Vitest tests” verification count is stale.

### QNX flow (locally blocked, externally verified)

```bash
make -C qnx qnx
```

On this machine correctly failed with status 2: `QNX build blocked: qcc not found ... source qnxsdp-env.sh`; `QNX_TARGET` is unset. No local QNX run is claimed. The reproducible licensed flow is:

```bash
. "$QNX_SDP_ROOT/qnxsdp-env.sh"
make -C qnx qnx
bash scripts/qnx-target-image.sh
bash scripts/qnx-target-run.sh
```

For this audit, the corresponding real evidence was instead verified from successful Actions run 48924876529 (head `2309dab85fe77b0c55a0bc331e8c8cdbb3b6e30e`, an ancestor of audited HEAD). Its target console contains QNX identity, both result payloads, collision decisions, `/dev/parry`, sporadic scheduling and devctl PASS. Add strict post-run assertions as described above before treating future green runs as automatic proof.

## 8. Documentation cleanup needed before submission

1. Remove stale pending/completed contradictions: `README.md:285,289` still says target run/build pending; `AUDIT.md:50-59` says QNX work remains despite earlier PASS statements.
2. Replace stale test totals and the remaining APS acceptance text.
3. Stop calling the ignored target console committed; either track it or cite the CI artifact.
4. Remove absolute bounded/WCET/cannot-starve/stays-within-budget language; publish exact workload, policies, target, sample count, percentiles and observed max.
5. Distinguish resource-manager/devctl proof from host simulator/browser proof and from TypeScript hosted fallback.
6. Correct malformed-frame, model-validation and 202-ack wording.
7. Resolve final-video status, track the chosen narration/storyboard/capture pipeline, repair VO timings, and produce/ffprobe the final MP4 before marking it complete.
