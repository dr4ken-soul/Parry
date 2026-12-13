# Parry app/lib audit for the current demo video

## Scope and completion

- Enumerated the requested set with `git ls-files -- app lib` from `/root/Parry`: **19 tracked files**.
- Read all 19 files completely; every read returned `truncated: false`.
- Read the current working-tree demo sources that define the spoken and on-screen claims: `demo-video/src/narration.md`, `demo-video/src/timeline.json`, `demo-video/src/mg/index.html`, and `demo-video/src/capture-app.mjs` (plus `render-mg.mjs` for scene timing). `git ls-files -- demo-video/src` returned no tracked entries, so these current demo sources are not part of the requested tracked app/lib set.
- Checked the numeric and provenance claims against `bench/results-qnx.json`, `bench/results-qnx-sched.json`, `artifacts/qnx-target-console.log`, `.github/workflows/qnx-build.yml`, `qnx/Makefile`, and `qnx/build/qnx-x86_64.mk`.
- No repository file was modified. This report is the only file written.

## Corrections to make in the demo

### 1. S6 sample count is wrong

- **Current narration:** `Over ten thousand samples.` (`demo-video/src/narration.md:43`)
- **Evidence:** both QNX result artifacts contain exactly `"samples":10000`.
- **Replace with:** `Ten thousand samples.`

### 2. S3 overstates reason reporting for a pass

- **Current narration:** `It answers pass, limit, or veto, and it always tells you why.` (`narration.md:24`)
- **Implementation:** `native-guard.ts:224-226` gives limits a limit reason but returns a pass with `reason: null`; `contracts.ts:2,76-77,99` also permits a null reason. Vetoes have a reason, including the hard-constraint vetoes.
- **Replace with:** `It answers pass, limit, or veto; limits and vetoes carry a reason code.`

### 3. Scope byte-identical passthrough to the QNX device path

- **Current narration:** `A safe command is forwarded byte for byte.` (`narration.md:36`)
- **Current S5 plate:** `LIMIT CLAMPS · PASS PRESERVES BYTES` (`timeline.json:21`), over host-simulator footage.
- **Evidence:** the byte-identical claim is specifically the `/dev/parry` golden path in `app/docs/page.tsx:46,55-62`, and the QNX target log reports `raw passthrough, safe pass, exact limit, veto, stats: PASS`. The TypeScript guard and SSE console exchange numeric arrays/JSON, not an actuator byte stream; a pass has `applied: null` (`native-guard.ts:225-226`).
- **Replace narration with:** `On the Q N X device path, a safe command is forwarded byte for byte.`
- **For the host-footage plate:** use `LIMIT CLAMPS · PASS FORWARDS THE ORIGINAL COMMAND`, or explicitly attach the byte-for-byte statement to the separate QNX target evidence rather than the host console.

### 4. Do not imply that every measured result is under 100 µs or always in microseconds

- **Current closing narration:** `answers in microseconds` (`narration.md:59`) is unqualified.
- **Evidence:** QNX p50/p99/p99.9 are 9.835/17.194/66.060 µs, but maximum is 1.528413 ms. The scheduling-stress maximum is 1.503489 ms.
- **Replace the sentence with:** `Parry. A motion-safety guard on the device path, with measured Q N X latency and visible reasons for intervention.`
- If a numeric close is preferred: `On Q N X eight in QEMU, it measured nine point eight microseconds at the median and seventeen point two at the ninety-ninth percentile, with the one point five three millisecond maximum reported.`
- **Related S2 tightening:** replace `One hundred microseconds is the budget Pah-ree holds itself to.` (`narration.md:19`) with `One hundred microseconds is Pah-ree's design budget, not a guaranteed upper bound.` The existing S2 graphic already says `design budget, not a guarantee`, and S7 correctly says the figure is a design budget.

### 5. Make the QNX execution environment explicit in S6 narration

- **Current narration:** `on the Q N X eight target itself` (`narration.md:40`).
- **Evidence:** the result target is `qnx-8.0-qemu-x86_64`, and the timing source is `ClockCycles`; this is a QEMU x86_64 target, not evidence from a physical robot or discrete hardware target.
- **Replace with:** `These numbers were measured on a Q N X eight target running in QEMU x86_64, using ClockCycles.`
- The existing S6C timeline evidence already correctly says `QNX 8.0 · QEMU x86_64`.

### 6. Correct the CI provenance wording

- **Current motion-graphics UI:** `CI builds six QNX binaries, boots the target, and commits its own measurements` (`demo-video/src/mg/index.html:193-194`).
- **Evidence:** the QNX makefile does define six binaries. The workflow builds them and has QEMU boot/measurement steps, but those steps are `continue-on-error`; the workflow **uploads** measurement artifacts and contains no git-commit step.
- **Replace with:** `The repository: CI builds six QNX binaries and can boot QEMU and upload target measurements; selected target output and results are committed.`
- **Current S6A evidence label:** `QNX TARGET · COMMITTED CI OUTPUT` (`timeline.json:22`). The committed target log is real, but this scoped review did not establish that the particular committed log was produced by CI. Safer label: `QNX TARGET · COMMITTED TARGET OUTPUT`.

### 7. Optional hook wording cleanup

- **Current S1 plate:** `EVERY COMMAND PASSES ONE GATE` (`timeline.json:17`). “Passes” can be confused with the `pass` verdict even though a vetoed command is also evaluated.
- **Clearer plate:** `EVERY JOINT COMMAND IS CHECKED BEFORE THE ACTUATOR`.
- Keep the claim scoped to commands routed through `/dev/parry`; the integration is an actuator-descriptor swap, not interception of arbitrary commands outside that path (`app/docs/page.tsx:55-62`).

## Claims that are supported and should remain

- **S1/S3 architecture:** three joint values are the wire/model dimension (`contracts.ts:60-63`; `native-guard.ts:9`), and `/dev/parry` is the documented resource-manager guard node. The three verdicts are `pass`, `limit`, and `veto`.
- **S3 verdict semantics:** the motion-graphics labels `PASS · original bytes`, `LIMIT · clamped command`, and `VETO · nothing forwarded` agree with the QNX documentation. Keep the byte wording associated with that QNX device-path diagram.
- **S4 live provenance:** `native guard through the local server bridge` and `host simulator, not QNX` match `capture-app.mjs:44-52`: it starts the native host `parry_sim`, the Node bridge, and Next.js with `BRIDGE_URL`. The capture waits for `connected target` before driving scenarios. Timeline labels `SERVER LIVE · HOST SIMULATOR · NOT QNX` and `NATIVE C GUARD · HOST TELEMETRY` are appropriately explicit, assuming the captured footage is the output of this script and not a replay fallback.
- **S4 collision outcome:** the collision scenario periodically makes obstacle distance unsafe (`native-guard.ts:253`); hard proximity violation returns `veto`, `reason: collision`, and `applied: null` (`native-guard.ts:174-175`). This is a deterministic hard-constraint veto, not necessarily a learned collision probability; the current narration does not claim otherwise.
- **S5 limit then pass:** out-of-range commands are clamped (`native-guard.ts:196-205`), and safe simulator commands proceed without a limit (`native-guard.ts:224-226,256-262`). The capture actually runs `joint_limit` and then `baseline_safe` (`capture-app.mjs:106-119`).
- **S6 primary QNX figures:** 9.8 µs p50, 17.2 µs p99, 66.1 µs p99.9, and 1.53 ms maximum are correct one-decimal/two-decimal presentations of 9,835 ns, 17,194 ns, 66,060 ns, and 1,528,413 ns. `ClockCycles`, QNX 8.0 QEMU x86_64, and 10,000 samples are correct.
- **S6 scheduling-stress graphic:** p50 9.3 µs, p99 37.2 µs, p99.9 89.3 µs correctly present 9,323 ns, 37,205 ns, and 89,329 ns. The artifact identifies a priority-1 `SCHED_RR` hog and a priority-60 `SCHED_SPORADIC` guard.
- **S6A target/device-path evidence:** the committed target log includes the quoted raw figures, `SCHED_SPORADIC priority=60`, `/dev/parry`, and the passing devctl client result. The graphic says selected values verbatim rather than claiming to show the entire raw log.
- **S6B:** `REAL APP · COMMITTED QNX RESULTS` is accurate. `app/benchmarks/page.tsx` is a static presentation of committed artifacts, not a live benchmark run; absent results remain pending rather than being replaced with estimates.
- **S7 architecture/scope:** resource manager, `resmgr_attach`/iofunc/devctl, sporadic scheduling at priority 60, `ClockCycles`, slog2, priority scheduling rather than APS, and no QNX OS 8.0 adaptive-partitioning claim agree with the app documentation and scheduling artifact. `100 µs` is a design budget, not a safety certification.
- **S7B:** the homepage includes the pipeline scene (`app/page.tsx:11`), and the capture locates a real canvas and waits for `Target telemetry`. `REAL APP · HOST TELEMETRY` must not be relabelled as QNX telemetry.
- **S8 repository statement:** code, committed QNX result JSON, and committed target output are present.

## Timeline verification

- `timeline.json` declares 1920×1080, 30 fps, and 154.0 seconds. Its segments are contiguous from 0.0 through 154.0 seconds with no gaps or overlaps; 154 seconds is below the three-minute limit.
- Narration starts at 0.6, 8.6, 22.4, 32.6, 55.9, 82.6, 107.4, and 134.4 seconds, matching the corresponding scene groups.
- `render-mg.mjs` contains older scene start times in comments, but the actual scene-duration values are compatible with timeline padding/trimming; these comments are not rendered UI claims.
- No timing change is required for the product-fact corrections above.

## Every requested tracked path: product facts and demo implications

### `app/api/control/route.ts`

- Accepts JSON actions for four scenarios (`baseline_safe`, `joint_limit`, `collision`, `cpu_stress`), `stop`, and boolean `stress`.
- Proxies validated actions to `${BRIDGE_URL || http://127.0.0.1:8787}/control` with a 2.5-second timeout; failure returns 503 and describes replay as view-only.
- **Demo implication:** this supports the local-bridge capture. Do not imply that this route controls the separate hosted `live=1` server-guard stream. Its error text says a QNX target is required, although the demo capture validly uses a native host simulator behind the same bridge.

### `app/api/demo/route.ts`

- A hosted health/demo probe selects the native host binary only if present and executable; otherwise it runs the TypeScript port. Target labels distinguish `host-simulator (native C guard)` from `server-guard (TypeScript port of the native C guard)`; neither label says QNX.
- Native mode runs three collision decisions; port mode runs 1–20 collision decisions and measures `step()` with `process.hrtime.bigint()`.
- Port `partition.cpu_pct` is hard-coded to 18.4 and `budget_ns` to 100,000.
- **Demo implication:** real host/server guard decisions are not QNX evidence, and the port partition fields are not measured CPU-partition evidence.

### `app/api/health/route.ts`

- Reports service name and whether bridge/QNX environment variables are configured; fixture mode is `labelled-replay-available`.
- **Demo implication:** this endpoint does not prove a connected target, a native engine, or a QNX run. Do not use it alone as live evidence.

### `app/api/stream/route.ts`

- Default mode first tries the local bridge `/stream`, then falls back to the dated bundled replay. `live=1` explicitly runs either native C host simulation or the TypeScript server guard, with distinct target labels and response headers.
- Native live mode runs 240 steps at 40 ms and emits status, scenario, decision, and latency messages. It does not emit partition messages, ignores its `stress` argument, and reports final scenario `elapsed_ms: 0`.
- TypeScript live mode emits every 120 ms, with latency/partition/scenario messages every ten ticks. Its scenario running update computes `Date.now() - target.scenarioMessage().elapsed_ms`, which yields a start-time-like value rather than elapsed milliseconds; it should use the message's `elapsed_ms` directly if that UI value is ever narrated.
- Replay emits five fixture decisions at 350-ms intervals, then fixture latency and partition summaries.
- **Demo implication:** the S4/S5 `connected target` assertion is important; replay must never be presented as live. Do not narrate native hosted stress-toggle behavior, native live partition utilization, or scenario elapsed times as verified from this route.

### `app/benchmarks/page.tsx`

- Static benchmark page; reads committed measured artifacts and shows `Pending` when a target has no result. QNX and Linux runs are separate, and percentiles are displayed from raw sample summaries rather than substituted design values.
- QNX text identifies `ClockCycles()` on QEMU x86_64; Linux identifies `clock_gettime`. The scheduling panel explicitly says priority isolation, not adaptive partitioning.
- **Demo implication:** S6B/S6C are supported. The page is evidence playback/presentation, not a live QNX measurement occurring during recording.

### `app/console/page.tsx`

- Metadata describes decisions, evidence, latency, and partition state; the page renders `ConsoleApp` from `components/console/ConsoleApp`.
- **Demo implication:** detailed console component rendering is outside the requested app/lib paths. The capture script's explicit live-state and scenario assertions are therefore important evidence for the filmed claims.

### `app/docs/page.tsx`

- Documents QNX SDP 8.0/QEMU x86_64 setup, `/dev/parry`, resmgr/iofunc/devctl, verdict/reason semantics, exact clamping, no forwarding after veto, and byte-identical safe-path passthrough.
- Lists reasons `joint_limit`, `velocity`, `collision`, `workspace`, and `payload`; calls 100 µs a design budget; separates QNX and Linux timing; and denies an APS claim on QNX OS 8.0.
- Says the hosted site is for labelled replay and a local checkout/bridge/QEMU target is for live control. That copy is now incomplete because `/api/stream?live=1` also provides explicitly labelled hosted native/TypeScript live modes.
- **Demo implication:** byte passthrough belongs to the QNX device-path evidence; do not generalize it to JSON/SSE host telemetry. Do not repeat the docs' replay-only hosted-site limitation as a complete description of current server capabilities.

### `app/error.tsx`

- Route-error UI states that no telemetry has been marked live as a result of the error and offers retry.
- **Demo implication:** an error view is not live proof; no demo correction is currently needed.

### `app/globals.css`

- Defines visual tokens, verdict colours, animation timings, panels, and typography; contains no product-performance claims.
- **Demo implication:** the motion graphics use the same general colours and visual vocabulary. Animation is presentation, not evidence of guard timing.

### `app/layout.tsx`

- Product metadata: `Every command gets one last look` and `A transparent AI motion-safety guard for QNX 8.0`; default site URL is `https://parry-xi.vercel.app`, matching the end card.
- **Demo implication:** “every command” remains an integration-path statement, not a claim about commands that bypass `/dev/parry`. No certification claim appears here.

### `app/not-found.tsx`

- 404 copy only; no product facts or demo claims.

### `app/page.tsx`

- Homepage composition includes Hero, PipelineSection, Beats, EvidenceTeaser, and QuickStart.
- **Demo implication:** supports calling the filmed pipeline a real app scene, but detailed wording inside those components is outside this requested file set.

### `lib/bench.ts`

- Reads `bench/results.json`, `results-qnx.json`, and `results-qnx-sched.json`; missing/malformed results become null, not placeholders. `micros()` divides nanoseconds by 1,000 and rounds display text to one decimal.
- **Demo implication:** the displayed 9.8/17.2/66.1 µs figures and 9.3/37.2/89.3 µs stress figures have the expected presentation rounding. The 1.53 ms maximum is a separate valid conversion from 1,528,413 ns.

### `lib/contracts.ts`

- Decision vectors (`joints`, `vels`, `cmd`, `applied`, and overshoot) contain three finite numbers; risk and collision probability are constrained to 0–1. Verdicts are pass/limit/veto; reasons may be null.
- Latency messages carry p50/p99/p99.9/max/sample count; partition messages carry guard/sim/hog percentages. Status may be connecting/live/replay/offline with optional run date and target.
- Percentiles use sorted nearest-rank selection (`ceil(q*n)`), and decision summaries count each verdict and track the greatest sequence number.
- **Demo implication:** a pass does not inherently carry a textual reason; correct S3. A partition-shaped field in a message is not by itself proof of QNX APS or measured host CPU use.

### `lib/native-guard.ts`

- Defines a 100,000 ns design budget and a deterministic three-DOF guard/model port. The model has 12 inputs, 8 tanh-hidden units, three softplus overshoot outputs, and one sigmoid collision output.
- Hard checks precede model evaluation: nonfinite state, payload, obstacle proximity, and workspace radius can veto. Model collision probability at least 0.80 also vetoes. Joint bounds and per-step velocity bounds clamp commands.
- A limit returns the applied vector; a pass returns `applied: null`. The simulator advances with the clamped command after a limit, the original command after a pass, and does not advance after a veto.
- Scenarios match the control API. Joint-limit injects an excessive joint command; collision injects close obstacle distance.
- **Demo implication:** S4/S5 intervention descriptions are supported, while “always tells you why” and byte-stream forwarding are not properties of this TypeScript interface. Hard collision vetoes should not be described as a specific learned probability.

### `lib/replay.ts`

- Replay run date is `2026-12-09`; source text explicitly says `illustrative values, not a measured run`.
- Five fixture records are reordered to 1041, 1042, 1045, 1043, 1044 so the veto arrives third. Fixture latency says `n: 5`; partition values are illustrative.
- Because the stream reducer rejects sequence numbers at or below the latest accepted sequence, that order leaves only 1041, 1042, and 1045 eligible for display; 1043 and 1044 arrive too late and are dropped. Thus a replay feed can show three decisions while its summary says five.
- **Demo implication:** never present this fixture as target proof, and do not narrate its visible count as the full five-record run without fixing/reconciling that behavior.

### `lib/server-live.ts`

- Native and TypeScript hosted targets have explicit non-QNX labels. Native usability requires an executable probe, not merely file presence.
- TypeScript mode measures real guard-step latency and can create real background CPU load. However, `DecisionMsg.partition.cpu_pct`, `guard_pct`, and `sim_pct` are fixed values (18.4/18.4/42.8), and `hog_pct` is generated from elapsed time; these are not measured partition telemetry.
- Latency summaries retain at most 2,000 recent samples. Changing scenario resets simulator sequence and samples. Native simulation is invoked as a host process and converted to the shared wire contract.
- **Demo implication:** do not describe the TypeScript server's partition percentages as measurements or its CPU hog as QNX scheduling isolation. Hosted live decisions can be real while those partition fields remain illustrative.

### `lib/stream.ts`

- Reducer retains at most 2,000 decisions, newest first, and drops any decision whose sequence is not greater than the latest accepted sequence. Verdict filters affect visibility only.
- Connection updates retain an existing run date/target when the incoming value is null/undefined; reset restores the initial state.
- **Demo implication:** fresh browser contexts, as used by `capture-app.mjs`, avoid stale cross-segment state. Reconnects/new sequence streams require care, and replay's reordered fixture loses older late-arriving sequence numbers. Sticky target labels should not be treated as independent provenance evidence.

### `lib/use-parry-stream.ts`

- Opens `EventSource` against `/api/stream`; adds `live=1`, scenario, and stress parameters only when hosted live mode is enabled. It validates decision messages and ignores malformed decisions.
- Status controls live/replay/offline labels; transport errors become `reconnecting`. Effect cleanup closes the stream, but the hook itself does not dispatch `reset` when reopening for changed mode/scenario/stress dependencies.
- **Demo implication:** the local capture uses the default bridge-proxied stream rather than `live=1`, matching its narration. `reconnecting` is not proof of a live target, and consumers must reset appropriately when switching to a sequence stream that restarts at 1.

## Bottom line

The demo is substantially well labelled: host simulation is explicitly distinguished from QNX, the main QNX figures match committed evidence, and the design-budget/not-APS qualifications are visible. The required factual corrections are the exact 10,000-sample count, pass-reason wording, QNX scoping of byte-identical passthrough, qualified closing latency language, and CI upload-versus-commit provenance. The remaining app/lib cautions concern replay ordering, synthetic partition fields, and live-stream state/elapsed-time handling; they should constrain any broader narration about what the on-screen telemetry proves.
