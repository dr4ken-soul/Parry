# Parry application full-coverage audit — consolidated report

Branch: `demo-video` · Audited HEAD: `75480c802d02a8d05474be16ba4ceae932a9082b` (same commit pinned by the native audit) · Date: 2026-12-13
Method: `git ls-files` enumerated all tracked files; coverage was diffed programmatically against the four existing reports (`/tmp/parry-docs-audit.md`, `/tmp/parry-native-audit.md`, `/tmp/parry-app-lib-audit.md`, `/tmp/parry-components-audit.md`); every still-uncovered application/source file was then read in full and every uncovered binary/image was verified by metadata/hash. No repository file was modified (`git status` remained `?? demo-video/` only).

## 1. Exact tracked-file count and coverage consolidation

**`git ls-files` returns exactly 170 tracked files.**

| Source report | Scope | Explicitly covered |
|---|---|---:|
| docs-audit | docs, config, evidence JSON, lockfile | 32 |
| native-audit | qnx 38, bridge 6, scripts 12, model 3, tests 7, .github 1 (+ supplements) | 67 + ~21 (partially ambiguous) |
| app-lib-audit | app 12, lib 7 | 19 |
| components-audit | components 21, assets 10 | 31 |

The union of the four reports' explicit per-file lists covers **144 of 170** files. **26 files (15.3%) were not explicitly covered by any report**; all 26 were closed out in this audit (see §2). Note: the native audit's supplement list says "bench/*, demo/*" without naming files; since `bench/run-host*.{mjs,d.mts}`, `bench/stats*.{mjs,d.mts}` and `demo/entrypoint.sh` may or may not have been in its 21 supplements, they were treated as uncovered and read here regardless.

The 26 uncovered files, by category:

- Source (10, read in full): `bench/run-host.mjs`, `bench/run-host.d.mts`, `bench/stats.mjs`, `bench/stats.d.mts`, `fixtures/generate.mjs`, `fixtures/generate.d.mts`, `demo/entrypoint.sh`, `next-env.d.ts`, `blender/build_scene.py`, `blender/audit_scene.py`
- Binaries (3, metadata+hash verified): `bin/parry_sim-linux-x86_64`, `runtime/parry_sim`, `blender/machine-line.blend`
- Images (8, dimension+hash verified): `artifacts/benchmarks-desktop.png`, `artifacts/console-desktop.png`, `artifacts/console-mobile-evidence.png`, `artifacts/demo-contact-sheet.jpg`, `artifacts/docs-desktop.png`, `artifacts/landing-desktop.png`, `public/apple-icon.png`, `public/favicon-{16,32,48}.png`, `public/a7-social-card-1200x630.jpg`, `public/scene/a5-machine-line.glb`, `public/scene/a6-machine-line-poster.jpg`

With the gap closed, all 170 tracked files are now covered: 144 from the prior reports + 26 from this one.

## 2. What the uncovered files actually are (this audit's findings)

### bench harness (regenerates the committed Linux baseline)
- `bench/run-host.mjs` — CLI path: `make -C qnx all` → run `./qnx/build/host/parry_latency` → validate the record is `target: linux-baseline`, `source: actual-host-run`, `workload: qnx/parry/guard.c+qnx/model/model.c` → atomic tmp+rename write. A second exported path, `runHostBenchmark()`, is a pure-JS `process.hrtime.bigint()` arithmetic workload (Linux-only, labelled `host-javascript-arithmetic`) — a different workload from the native C guard; the two must never be conflated. Implication: `bench/results.json` is reproducible from the repository without manual steps.
- `bench/stats.mjs` — nearest-rank percentile (`ceil(q*n)` over validated finite non-negative samples), p50/p99/p99.9/max. Confirms the percentile method claimed in the other audits. `.d.mts` files are matching type declarations.
- Demo implication: none negative; this strengthens provenance of the host baseline figures (230/301/350/17,427 ns).

### fixture generator (source of the replay data)
- `fixtures/generate.mjs` — deterministic generator of `fixtures/sample-run.jsonl`: header + 12 decisions cycling pass→limit→veto via `(seq-1)%3` (4/4/4), synthetic latency 38,000–73,500 ns, fixed timestamps, `run_date: 2026-12-09`, `fixture_only: true`, `source: REPLAY`. Confirms the docs-audit's fixture statistics at the generator level; the committed JSONL is regenerable. `.d.mts` is types.

### Docker demo entrypoint
- `demo/entrypoint.sh` — runs the **host** `parry_sim` with `--listen --bind 127.0.0.1 --telemetry-port 9700 --control-port 9701 --target-label host-simulator`, waits for the control port, then `exec node /app/bridge/server.mjs`. Confirms the Docker demo is a host simulator behind the real bridge — not QNX.

### Blender pipeline (source of the 3D assets)
- `blender/build_scene.py` — fully procedural scene author. Constructs exactly **31 meshes** (rail bed + 2 guide rails + 5 ties = 8; controller housing/face + 6 fins + status lamp = 9; 2 gate uprights + lintel + sill + deflection vane + veto lamp = 6; joint + spindle + end effector + 2 jaws = 5; 3 command packets), **6 materials**, **3 area lights**, one **ortho** poster camera, and 3 text labels authored **after** GLB export. Exports GLB to `public/scene/` then copies to `assets/`; renders Cycles 128 samples at 1920×1080; saves `machine-line.blend`. This explains and confirms the components-audit's GLB finding (31 nodes/meshes, no camera/lights/animations/textures in the GLB) and README's asset claims.
- `blender/audit_scene.py` — read-only audit harness asserting ≥30 objects, 3 lights, ORTHO camera, CYCLES, 1920×1080, required meshes/labels and both output files; prints `BLENDER_SOURCE_AUDIT=PASS`.

### Binaries and images (metadata verification)
- `bin/parry_sim-linux-x86_64`: ELF 64-bit x86-64, **statically** linked, 951,096 B, sha256 `6910be36…`. `runtime/parry_sim`: ELF x86-64 PIE, dynamically linked, 108,256 B, sha256 `d97f3ea3…`. Neither is a QNX binary (confirms native-audit).
- `blender/machine-line.blend`: Blender 3D 4.03 format, 794,192 B.
- Byte-identity confirmed: `public/scene/a5-machine-line.glb` ≡ `assets/a5-machine-line.glb` (sha256 `9fb6894d…`), `public/scene/a6-machine-line-poster.jpg` ≡ `assets/…` (`7e56dfba…`), `public/a7-social-card-1200x630.jpg` ≡ `assets/…` (`b4a9d3b0…`).
- New metadata: `public/apple-icon.png` 180×180 PNG; favicons 16/32/48 PNG; the six `artifacts/` screenshots are 1440-wide (2538/2065/4197/6364 px tall), `console-mobile-evidence.png` 360×2892, `demo-contact-sheet.jpg` 1440×540 JPEG. All six verified as real rendered content (pixel statistics: stdev 12–23, 176–249 grey levels — not blank/placeholder), dark theme.

## 3. Real UI workflows (consolidated; all source-derived)

- **Console** (`/console`): `useParryStream` opens SSE to `/api/stream` → reducer keeps ≤2,000 decisions newest-first and drops sequences ≤ latest accepted → DecisionFeed (verdict/reason/latency/risk rows, keyboard nav), GateBand (counts/filters, `/dev/parry` gate label), StatusStrip (bridge/target labels, replay run date, reconnecting), PartitionPanel (guard/sim/hog bars, stress switch), LatencyHistogram (8 dynamic-range buckets, p50/p99/p99.9/max computed from the current buffer), EvidenceDrawer (desktop aside / mobile sheet, raw JSON, WAAPI row-to-drawer animation), ScenarioRunner (four scenarios, elapsed timer, run/stop). Local control goes through `/api/control` → bridge `/control`; hosted `live=1` switches stream parameters.
- **Streaming modes**: default = bridge `/stream` with explicit replay fallback; `live=1` = native host simulator if the binary is executable, else the TypeScript server-guard (distinct non-QNX labels); replay = dated 2026-12-09 fixture.
- **Routes**: `/` (Hero + PipelineSection + Beats + EvidenceTeaser + QuickStart), `/console`, `/benchmarks` (static playback of committed JSON, "Pending" for missing targets), `/docs`.
- **3D**: client-only R3F canvas, 31-mesh GLB, Catmull-Rom scroll camera, 3 procedural moving packets, poster fallback on WebGL failure/context loss, offscreen pausing, DOM text alternative.
- **Demo capture path** (host proof): `capture-app.mjs` → host `parry_sim` → Node bridge → production Next.js, driving real scenarios and asserting on-screen state; consistent with the UI above.

## 4. Shipped vs planned

**Shipped and evidenced:** portable C guard/model/sim/latency/sched-stress binaries (host + QNX-target CI run 48924876529 with `bench/results-qnx*.json` matching CI artifacts); QNX resource manager + devctl client (target-verified, regular-file capture backend); Node bridge (TCP 9700/9701 → SSE 8787); full Next.js app (4 routes, console, benchmarks, docs); R3F 3D scene + Blender procedural pipeline + audit script; deterministic replay fixture + generator; offline NumPy trainer + golden vectors; 36 Vitest + 57 native + 3 Python tests passing; Docker host-simulator demo; favicon/social assets; regenerable host benchmark harness.

**Planned / not delivered:** final 154 s film (`demo-video/out/` empty; older ignored MP4 is 94.48 s, 25 fps, silent); `PRODUCTION-SUMMARY.md`; public YouTube URL; QNX target networking (io-sock → hostfwd → bridge chain never demonstrated; console shows `if_up: tries exhausted`, sshd memory fault); hosted native stress events (`stress` accepted but unused); any APS story (impossible on QNX OS 8.0 — correctly replaced by `SCHED_SPORADIC` priority scheduling); reduced-motion branch (deliberately absent per spec); multi-arm/persistent history/accounts (deferred); `score.py` original-score rendering (timeline currently selects a CC BY 4.0 Kevin MacLeod track instead).

## 5. Required demo corrections (deduplicated across all four reports)

**Factual (must fix before recording):**
1. S6 "Over ten thousand samples" → **exactly 10,000**.
2. S3 "always tells you why" → passes carry `reason: null`; only limits/vetoes carry reason codes.
3. S5 byte-for-byte passthrough is proven only on the **QNX `/dev/parry` device path** (devctl byte-capture); scope the sentence there; the TS/SSE console exchanges JSON, not bytes.
4. S2/S8: 100 µs is a **design budget, not a guarantee**; unqualified "answers in microseconds" must disclose p50 9.8 µs / p99 17.2 µs and the **1.53 ms** observed max (1.50 ms under stress).
5. S6: name **QEMU x86_64 + `ClockCycles`** for the QNX figures.
6. S1/S3 "every command" overbroad: only exact-size+magic structured frames are validated and fail closed; other payloads intentionally pass raw.
7. Collision veto is a **deterministic hard-constraint** (obstacle distance checked before the MLP; `risk: 0`), not learned inference.
8. Storyboard omits the required **host-Linux baseline comparison** and **measured scheduling-stress run** (CLAUDE.md 124–126); sourced figures: host 230/301/350/17,427 ns; QNX sched 9,323/37,205/89,329/1,503,489 ns.

**On-screen labels:**
9. S4/S5: keep "HOST SIMULATOR · NOT QNX"; change "SERVER LIVE" → "LOCAL LIVE/LOCAL BRIDGE" (capture uses the local bridge, not `live=1`).
10. S6A "COMMITTED CI OUTPUT" is false: `artifacts/qnx-target-console.log` is **untracked/ignored**; cite the CI run URL or deliberately track the log; annotate the old log's `budget=100ms period=1000ms` unit typo (actual 100 µs/1 ms) and its boot/network faults.
11. MG "CI … commits its own measurements" → CI builds six binaries, boots QEMU and **uploads** artifacts (`continue-on-error`); no commit step.

**App fixes before recording:**
12. Stream-reset bug: mode/scenario switches never dispatch `reset`; sequence guard drops restarted streams (can suppress or mix evidence).
13. Synthetic partition values (18.4/42.8/time-varying hog) on the TS server path must be relabelled/removed; hosted native stress is unimplemented, so "Runs a real CPU hog" is only partly true.
14. HTTP 202 = control bytes written to socket, not target acknowledgement.
15. Replay ordering bug: reordered fixture sequences 1043/1044 are dropped by the reducer (feed shows 3, summary says 5).

**Production/docs reconciliation:**
16. Runtime drift: timeline.json 154.0 s vs storyboard 2:32 vs scenes 2:30 vs narration headings 2:34; VO overruns S1/S6/S7; wpm figures inconsistent across docs.
17. Music: CC BY 4.0 track in timeline vs "one original score / no copyrighted music" claims; `score.py` references a missing `CREDITS.md`; resolve + attribute.
18. Motion rules: no invented logo (use `assets/parry-logo.png` unchanged), no risk-value count-up (only run clock/event counters), no flash/zoom directions, muted token `#74838D` vs `--ink-muted #6D7A84`.
19. Stale doc claims to clean: unsupported 86.5 µs stress p99 (APP_BLUEPRINT), "submitted"/"106.4 s MP4 exists"/pending-vs-done contradictions (README/AUDIT/APP_BLUEPRINT/SUBMISSION), legacy APS acceptance text, codelab `joint_limit`-produces-veto error (it produces 20 limits, 0 vetoes), stale test counts (25 Vitest vs current 36; browser-smoke artifact has 19 checks), Node 20 docs vs Vitest 5.1.2's ≥22 requirement, `DEMO.md` "no MP4" wording (none is *committed*, but ignored files exist).

## 6. Limitations

- **Visual inspection of the six `artifacts/` screenshots was blocked**: the vision-analysis service rejected every request (HTTP 400) at both original and downscaled sizes. They were instead verified programmatically (valid PNG/JPEG, exact dimensions, non-blank rendered content); their on-screen text was not OCR-read.
- The native audit's `bench/*`/`demo/*` supplement scope is ambiguous in its prose; the five ambiguous files were read here in full, so coverage does not depend on that ambiguity.
- This audit consolidated prior findings and closed the 26-file gap; it did not re-run benchmarks, tests, builds, or the demo (prior audits' executed results are cited as reported).
- `demo-video/` (untracked, ~367 files) is outside the 170 tracked-file count; it was audited by the prior reports and is reflected in §4–5.
- Binaries and `.blend` are binary formats: verified via `file`, sizes, sha256, and image header/dimension parsing, not content reads.
