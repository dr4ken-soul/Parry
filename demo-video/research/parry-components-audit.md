# Parry components, assets, console/3D and demo-video audit

## Scope and coverage

- Command used for the authoritative scope: `git ls-files -- components assets` in `/root/Parry`.
- **Coverage: 31/31 tracked files**, totaling **11,719,402 bytes**: **21/21 component files** and **10/10 asset files**.
- All 21 TSX files and `assets/.gitkeep` were read completely. All eight images were metadata-inspected and passed Pillow integrity verification. The GLB was parsed from its binary container and JSON chunk, including geometry, scene, node, material and animation metadata.
- Supporting source/evidence was read where needed to test the components' claims: the stream reducer/hook and API routes, hosted target, bridge, benchmark JSON, target log, demo recorders, and the current `demo-video` production files. This was a source-and-artifact audit; no new browser run or application build was performed.
- No repository files were changed.

## Bottom line

1. **The console is a substantial implementation, not a static mock.** It consumes SSE, handles live/replay/reconnecting states, filters and buffers decisions, exposes evidence and raw JSON, calculates histograms/percentiles, supports keyboard/deep-link/mobile interactions, and can drive local-bridge or hosted-server scenarios.
2. **“Live” has distinct meanings.** Local live mode can use the real native simulator through TCP and the Node bridge. Hosted live mode runs either the native host simulator or a TypeScript guard on the web server; the UI explicitly says this is **not QNX**. Hosted guard decisions and guard execution timings are real computations, but hosted TypeScript partition percentages are synthetic, and native hosted stress is not implemented.
3. **The 3D scene is real GLB + React Three Fiber.** It has a scroll-scrubbed camera, three procedural animated packet meshes, lighting, offscreen pausing and a genuine poster fallback. It is not a telemetry-driven plant simulation, and the GLB itself has no animation, camera, lights or textures.
4. **A final public demo submission is not complete.** The tracked submission still has a YouTube placeholder. A new, entirely untracked `demo-video/` pipeline has captures, motion-graphics clips, voice takes and an assembler, but no final `demo-video/out/parry-demo.mp4`, mixed audio, final QC report or production summary. An older ignored `artifacts/parry-demo.mp4` exists, but it is a **94.48-second, 25 fps, silent** recording—not the planned **154-second, 30 fps, H.264 + AAC** film.
5. **Several demo/documentation claims are stale or contradictory.** In particular, “submitted,” “106.4-second MP4 exists,” “committed CI output,” “one original score,” and some storyboard UI descriptions do not match the current tree.

## Complete tracked inventory

### Components (21/21)

| File | What is actually implemented |
|---|---|
| `components/console/ConsoleApp.tsx` | Owns live/scenario/stress UI state; opens SSE through `useParryStream`; visible 2,000-decision buffer; auto-selects latest limit/veto; veto beat; filters; evidence deep links; local `/api/control` stress and hosted connection-parameter stress; animated drawer close; explicit SERVER LIVE/not-QNX and replay/reconnecting strips. |
| `components/console/EvidenceDrawer.tsx` | Desktop evidence aside and mobile modal sheet; reason explanations; guard latency, risk, collision, CPU/budget, overshoot and applied-command rendering; raw JSON; Escape, focus trap/return and row-to-drawer WAAPI geometry. |
| `components/console/LatencyHistogram.tsx` | Eight dynamic-range SVG buckets and p50/p99/p99.9/max calculated from the current decision buffer; empty state and accessible text table. No fixed 100 µs budget marker. |
| `components/console/PartitionPanel.tsx` | Guard/sim/hog bars and stress switch; local control errors are not presented as successes. Labels values “observed,” although hosted TypeScript values are not observed (see findings). |
| `components/console/ScenarioRunner.tsx` | Four scenarios, elapsed timer, run/stop controls, local bridge requests and hosted scenario switching by changing stream parameters; replay controls disabled. Hosted stop means return to `baseline_safe`, not a backend `stopped` event. |
| `components/console/StatusStrip.tsx` | Bridge/target/partition status, target label, replay run date and reconnecting indicator. |
| `components/landing/BeatImage.tsx` | Next/Image with requestAnimationFrame-throttled scroll/resize parallax custom property and cleanup. |
| `components/landing/Beats.tsx` | Read/Predict/Decide sections using A2–A4; images explicitly captioned “Illustration,” not product evidence. |
| `components/landing/EvidenceTeaser.tsx` | Reads real benchmark JSON at render/build time; shows p99.9, target and sample count or explicit measurement-pending cells; links methodology. |
| `components/landing/Hero.tsx` | Decorative A1 background, product copy and CTAs; embeds the live/replay decision stream. |
| `components/landing/QuickStart.tsx` | Three documented QNX SDP/QEMU/bridge reproduction steps; no embedded video. |
| `components/scene/PipelineScene.tsx` | Client-only R3F Canvas, GLTF loader, Catmull-Rom scroll camera, three moving procedural boxes, three lights, DPR/antialiasing controls, context-loss watcher, error boundary and poster. |
| `components/scene/PipelineSection.tsx` | Dynamic import with SSR disabled; WebGL capability check; sticky 170/240vh scroll track; IntersectionObserver/document-visibility render pausing; DOM stage labels/progress and ordered text alternative. |
| `components/shell/Footer.tsx` | Navigation, pointer-tracked sheen, giant wordmark, target facts, dynamic year and “every figure measured” claim. |
| `components/shell/TopBar.tsx` | Fixed responsive navigation with active route state and brand. |
| `components/stream/DecisionFeed.tsx` | Decision buttons, verdict/reason/latency/risk display, selected row focus, ArrowUp/ArrowDown navigation and compact mode. |
| `components/stream/GateBand.tsx` | Connection indicator, `/dev/parry` gate label, all/pass/limit/veto counts and filters, compact mode and beat class. |
| `components/stream/HeroStream.tsx` | Independent SSE consumer, five-row compact stream, live/replay footer and veto count. Its accessibility name remains “Live Parry decision stream” even during replay. |
| `components/stream/VerdictChip.tsx` | Semantic pass/limit/veto chip using shared colour tokens. |
| `components/ui/Brand.tsx` | Next/Image rendering of `parry-logo.png`, optional priority loading. |
| `components/ui/Reveal.tsx` | IntersectionObserver reveal with direction/visibility data attributes and cleanup; motion is always enabled by design. |

### Assets (10/10)

| File | Bytes | Binary metadata / role |
|---|---:|---|
| `assets/.gitkeep` | 1 | Single newline; read completely. |
| `assets/a1-hero-metal-macro.jpg` | 2,117,782 | Valid baseline JPEG, RGB, 2688×1512, 300 dpi, no EXIF; decorative hero background. |
| `assets/a2-beat-read-gate-capsule.jpg` | 2,894,212 | Valid baseline JPEG, RGB, 2688×1512, 300 dpi, no EXIF; Read illustration. |
| `assets/a3-beat-predict-trajectory-cone.jpg` | 2,387,201 | Valid baseline JPEG, RGB, 2688×1512, 300 dpi, no EXIF; Predict illustration. |
| `assets/a4-beat-decide-arrow-deflection.jpg` | 2,365,057 | Valid baseline JPEG, RGB, 2688×1512, 300 dpi, no EXIF; Decide illustration. |
| `assets/a5-machine-line.glb` | 337,100 | Valid glTF 2.0 binary; details below. Runtime copy is byte-identical at `public/scene/a5-machine-line.glb`. |
| `assets/a6-machine-line-poster.jpg` | 182,923 | Valid baseline JPEG, RGB, 1920×1080. Blender comments identify `machine-line.blend`, 2026/12/10, frame 1, Cycles, 128 samples and 02:41.90 render time. Runtime poster is byte-identical. |
| `assets/a7-social-card-1200x630.jpg` | 60,389 | Valid baseline JPEG, RGB, 1200×630; no reference in the audited components (usage is outside this scope). |
| `assets/parry-favicon.png` | 1,139,498 | Valid PNG, RGB, 1254×1254, non-interlaced; no reference in the audited components. |
| `assets/parry-logo.png` | 175,736 | Valid PNG, RGBA, 1254×1254, non-interlaced; used by `Brand`. |

### GLB metadata

- Container: `glTF`, version 2; declared and actual length both 337,100 bytes; JSON chunk 27,464 bytes; BIN chunk 309,608 bytes.
- Generator: `Khronos glTF Blender I/O v4.3.47`; one scene and one buffer.
- **31 nodes, 31 meshes, 31 primitives, 6 materials, 6,404 triangles**, and 8,968 position vertices summed per primitive (not a unique-vertex count).
- Geometry names cover the rail bed/guides/ties, controller and fins, Parry gate and deflection vane, actuator/spindle/jaws, and three static command packets.
- Materials: Recessed black, Machined edges, Brushed graphite steel, Pass indicator, Command alloy, Veto marker. `KHR_materials_emissive_strength` is used; no extension is required.
- **No cameras, lights, animations, skins, textures or images** in the GLB. The R3F code supplies the camera and lights. The Blender source/poster's orthographic camera/lights/labels must not be described as exported GLB objects.
- The loaded scene already contains three static packet meshes; `PipelineScene` adds three more procedural packets. Only the latter move.

## Console: real capabilities and boundaries

### Implemented data/control paths

- `useParryStream` opens `EventSource('/api/stream?...')`, parses status/decision/latency/partition/scenario events and relies on EventSource reconnection. Malformed decisions are ignored safely.
- The reducer retains at most 2,000 decisions, recomputes counts and filters the visible list. This is an **in-memory current-buffer view**, not persistent run history or a lifetime total.
- Without `live=1`, `/api/stream` first attempts the configured Node bridge. A public deployment normally cannot reach localhost, so it emits explicitly labelled replay fixtures. Local controls are forwarded by `/api/control` to the real bridge and return upstream errors rather than fake success.
- Hosted live mode probes native executability rather than merely checking file presence. If native execution works it streams native JSONL; otherwise it runs the TypeScript guard. Guard elapsed time is measured with `process.hrtime.bigint()` in the TypeScript path. Neither engine is QNX, and the UI names the active engine.
- Local/native scenarios and collision/limit/pass outcomes are real simulator/guard outputs. This is still a **simulated plant**, not evidence of commands reaching physical motors.

### Source-derived defects and misleading states

1. **High: sequence/state reset bug across target or scenario changes.** `useParryStream.ts:18-56` opens a new SSE connection but never dispatches `reset`. `stream.ts:39-42` drops every decision whose sequence is `<= counts.latestSeq`. Hosted native/TypeScript targets restart sequence numbering when a new stream/scenario is created. Old replay/live decisions, partition and scenario state also remain in the reducer. Consequently, switching replay → live or changing hosted scenarios can temporarily—or for a short run completely—suppress new decisions and mix evidence from different targets. New browser contexts in the demo avoid the replay → live case, but the limit → baseline capture needs explicit verification for this reset case.
2. **High: native hosted stress is unimplemented.** `app/api/stream/route.ts:93-139` accepts `stress` in `nativeLiveStream` but never uses it and emits no partition events. Nevertheless, `ConsoleApp.tsx:90-104` treats hosted stress as a connection-parameter update, and `PartitionPanel.tsx:32` says “Runs a real CPU hog on the server target.” That statement is only partly true for the TypeScript fallback, not for the native hosted path.
3. **High: hosted TypeScript partition figures are synthetic, not observed.** `lib/server-live.ts:127-143` does run a real periodic busy loop, and `nextDecision()` measures real guard execution time. But `guard_pct: 18.4`, `sim_pct: 42.8`, per-decision `partition.cpu_pct: 18.4`, and the time-varying `hog_pct` formula at lines 182-189 are constants/generated values. This conflicts with `PartitionPanel`'s “observed” label and the blanket footer/EvidenceTeaser claims that every figure is measured/nothing is estimated.
4. **Medium: SERVER LIVE and controls are optimistic.** `liveMode` immediately renders the SERVER LIVE strip and enables scenarios/stress even while the new stream is connecting or has failed. Hosted scenario Run/Stop updates connection parameters and local UI state; there is no control acknowledgement. The old replay strip can coexist briefly because stream state is not reset.
5. **Medium: veto beat can latch during a flood.** In `ConsoleApp.tsx:42-52`, an early return during the two-second debounce also runs cleanup for the prior timeout. A continuing non-pass stream can repeatedly cancel the only timeout that would set `beating=false`. The code throttles new triggers but does not guarantee a 560 ms visual beat.
6. **Medium: local target copy is too narrow.** `ScenarioRunner.tsx:67` says non-hosted controls affect “only the local QEMU simulation,” yet the demo recorder uses the same controls with a native Linux host simulator. Use the actual target label rather than inferring QEMU from local bridge mode.
7. **Low: hero semantics are less honest than visible text.** `HeroStream.tsx:10` always has aria-label “Live Parry decision stream,” and lines 18-19 show “Target telemetry” for every non-replay state, including connecting/offline/reconnecting. The visible replay state itself is labelled correctly.
8. **Conceptual boundary:** GateBand continues to display `/dev/parry` for the hosted TypeScript engine, which does not attach a QNX device node. The SERVER LIVE/not-QNX strip is therefore essential and should remain visible in demo crops.

### Deliberately absent or deferred

- No accounts, analytics, hardware Raspberry Pi demo, multi-arm support or persistent run history in these components. The blueprint explicitly defers the latter three.
- No reduced-motion branch: this is intentional in the repository specification and enforced by lint, not an unfinished accidental omission. Scene rendering still pauses offscreen/when the document is hidden.
- The histogram is derived from the current buffer and has no persistent target-run archive. Benchmark pages, not this histogram, are the appropriate place to attribute QNX/host clock results.

## 3D: real capabilities and non-capabilities

### Real

- `PipelineSection` loads `PipelineScene` only client-side and shows the Blender poster during dynamic loading, on unsupported WebGL, on context loss or on a scene error.
- R3F loads the actual 31-mesh GLB. A Catmull-Rom curve moves the perspective camera with reversible scroll progress and changes its look target.
- Three additional box meshes move horizontally with elapsed time and bob sinusoidally. Ambient, directional and red point lighting are supplied in code.
- DPR is capped at 1.75, antialiasing is enabled, and `frameloop` changes between `always` and `never` according to intersection/document visibility.
- A DOM text alternative and staged labels explain controller → gate → actuators independently of WebGL.

### Not implemented / do not claim

- No skeletal/mechanical animation, GLTF animation playback, physics, collision simulation, actuator control, or live decision-to-scene binding. Packet motion is time-based, not telemetry-based.
- No GLB camera or light rig; the Blender poster and WebGL scene are related render paths but not identical renderers.
- No user orbit/zoom controls and no video background.
- The scene illustrates architecture; it is not proof that a veto reached a physical actuator.

## Demo-video claim audit

### Current artifact status (verified on disk and with Git/ffprobe)

- `git status --short` reports **`?? demo-video/`**: the entire new production directory is untracked. It contains 367 files at audit time.
- All 12 picture inputs named by `src/timeline.json` exist. The four real-app captures have recorded zero page/console errors in their JSON logs. Raw VO takes for S1–S8 exist.
- `demo-video/out/` exists but is **empty**. `work/`, `audio/processed/`, `audio/music.wav`, `audio/narration.wav`, `audio/mix.wav` and `src/overlays.ass` do not exist. Therefore the new film has **not been assembled or mixed**.
- `artifacts/parry-demo.mp4` and `.webm` do exist but are ignored/untracked. ffprobe reports **94.480 s, 1920×1080, 25 fps**, one video stream and **no audio stream**; MP4 is H.264, WebM is VP9. This is an older app recording, not the planned narrated film.
- `SUBMISSION.md:113` still says “YouTube URL — add after upload.” No public demo URL or completed submission can be inferred.

### Claim matrix

| Claim / plan | Audit result |
|---|---|
| `APP_BLUEPRINT.md:301`: “Demo video + submission — submitted.” | **False for the current tree.** The same file's header says both remain open, and `SUBMISSION.md` has no YouTube URL. |
| `DEMO.md`: repository deliberately contains no pre-made MP4. | **True only for the tracked Git tree.** The workspace contains ignored 94.48 s MP4/WebM recordings. The sentence should say “no MP4 is committed,” not imply no file exists. |
| `AUDIT.md:9`: a real 106.4 s MP4 “exists.” | **Stale present tense.** No current 106.4 s output was found. Line 48 more accurately describes a historical 106.4 s recording that was removed; the currently present older MP4 is 94.48 s. |
| New storyboard deliverable: 1920×1080, 30 fps, H.264 + AAC. | **Planned, not delivered.** The assembler is configured to produce this, but the output is absent. The older MP4 fails the fps/audio/final-edit description. |
| `STORYBOARD.md`: all 20 framework files read; see `PRODUCTION-SUMMARY.md`. | **Unsubstantiated/inconsistent.** `PRODUCTION-SUMMARY.md` is absent, while `DIRECTION-NOTES.md:4-6` explicitly lists framework files still remaining to read. |
| `timeline.json`: S4/S5 evidence “SERVER LIVE · HOST SIMULATOR · NOT QNX.” | **Host simulator/not QNX is correct; SERVER LIVE is the wrong mode label.** `capture-app.mjs` uses local native simulator → local Node bridge → production Next.js without `live=1`. Use “LOCAL LIVE” or “LOCAL BRIDGE,” matching the narration's “local server bridge.” |
| S4 real collision veto and native guard evidence. | **Supported as host proof.** The capture script drives the real production console and waits for “Collision risk”; the capture error log is empty. It is not QNX proof and not a physical actuator demonstration. |
| S5 “Limit clamps · pass preserves bytes.” | **The verdict behaviour is supported by the native implementation/evidence, but the browser capture alone does not prove byte identity.** Retain the native devctl/test evidence for the byte-for-byte claim. Do not infer byte identity from formatted applied-command text. |
| `timeline.json`: S6A “QNX TARGET · COMMITTED CI OUTPUT.” | **Incorrect as stated.** `artifacts/qnx-target-console.log` exists but is untracked; `git ls-files` lists only `bench/results-qnx.json` and `bench/results-qnx-sched.json` as tracked QNX evidence. Either commit provenance deliberately or remove “COMMITTED.” The log also contains boot/network faults before the PASS lines, so selected excerpts must not be represented as a fault-free full boot log. |
| QNX normal-run numbers in narration/MG: p50 9.8 µs, p99 17.2 µs, p99.9 66.1 µs, max 1.53 ms, n=10,000. | **Matches tracked `bench/results-qnx.json` after rounding:** 9,835 / 17,194 / 66,060 ns and 1,528,413 ns. Target is QNX 8.0 QEMU x86_64, clock `ClockCycles`, source `actual-qnx-run`. |
| Scheduling/hog figures in MG: p50 9.3 µs, p99 37.2 µs, p99.9 89.3 µs; priority-1 hog. | **Matches tracked `bench/results-qnx-sched.json` after rounding:** 9,323 / 37,205 / 89,329 ns, max 1,503,489 ns. Keep these separate from normal-run figures. `APP_BLUEPRINT.md:308` instead says p99 86.5 µs and is stale relative to the artifact. |
| “100 µs design budget, not a guarantee/certification.” | **Correct and necessary.** Both QNX normal and scheduling runs have max outliers above 100 µs. Never edit this into “every command completes within 100 µs” or a safety guarantee. |
| “One original score” / “no copyrighted music.” | **Current sources contradict each other.** `score.py` can synthesize an original 150 s CC0 score, but no rendered score exists and `timeline.json` selects Kevin MacLeod's “Deliberate Thought,” **CC BY 4.0**, a copyrighted third-party licensed track. `score.py` references a missing `CREDITS.md`. Choose one music strategy, supply attribution if using CC BY, and reconcile the docs before release. |
| Final QC: ffprobe, EBU R128, true peak, zero black frames, no clipping/collisions, full-viewer pass. | **Not completed/verifiable.** No final film or final QC report exists. The assembler checks per-segment frame counts and sets loudness targets, but that is not an EBU measurement, black-frame check or visual/full-viewer approval. Zero browser errors in capture logs are not final-film QC. |

### Timeline and UI-description drift

- The current authoritative assembly timeline is **154.0 seconds (2:34)**; its segment durations sum exactly to 154.0 and are contiguous. This is under three minutes.
- `STORYBOARD.md` says target **2:32**, its last scene ends at **2:30**, `narration.md` headings run to **2:34**, `score.py` generates **150.0 s**, and `render-mg.mjs` comments still describe a 150 s arrangement. These are different production revisions. Use `timeline.json` for assembly, then update the storyboard/narration/score comments and audio plan rather than quoting mixed runtimes.
- The older storyboard describes UI effects that the actual console does **not** implement: a 240 ms right-slide drawer, a risk-value count-up, a standalone `collision` reason chip, and original-command strike-through beside the clamp. Actual code uses a 320 ms row-to-drawer geometry animation, static formatted risk, “Collision risk” heading plus verdict chip, and only applied values. The feed/scenario are on the left and evidence on the right at desktop, not the reverse arrangement described in S4.
- The current timeline uses real app captures plus overlays and is therefore closer to reality than those storyboard descriptions. Any added strike-through/count-up/re-layout must be clearly treated as motion-graphics annotation, not represented as native console functionality.
- Capture sources are broadly sufficient for the planned trims/pads: for example, console-veto is 22.0 s with a planned 1.5 s end pad into a 23.5 s segment; MG end is 19.5 s with a 0.5 s pad into 20.0 s. This confirms input availability, not successful assembly.
- VO metadata also needs cleanup: `narration.md` advertises 131–165 wpm, while `vo-lineup.json` measures approximately 149.4–188.2 wpm; `vo.py`'s docstring names Alan while its model is Cori; transcripts render the product as “Perry/peri” in places and include “Under the hooded.” These are QA issues, not evidence that the final narration has passed review.

## Required actions before honest demo sign-off

1. Fix or explicitly work around stream resets before recording scenario/target transitions; clear old target evidence and ensure new sequence numbers are accepted.
2. Do not show hosted stress/partition values as measured until the native stress path is implemented and synthetic TypeScript partition values are relabelled or replaced with observations.
3. Render the 154 s film from the current timeline, then probe duration, 1920×1080/30 fps, H.264 video and AAC audio; run loudness/true-peak, black-frame, text-layout and full-viewer checks.
4. Replace “SERVER LIVE” with the accurate local-bridge label in S4/S5 and remove or substantiate “COMMITTED CI OUTPUT.”
5. Keep normal QNX and scheduling-stress percentiles separate, preserve the design-budget/not-certified qualification, and label all host captures “not QNX.”
6. Resolve original-score versus CC BY music, attribution/credits and the no-copyrighted-music wording.
7. Reconcile runtime/UI claims across `STORYBOARD.md`, `DEMO.md`, `AUDIT.md`, `APP_BLUEPRINT.md`, narration and timeline; add the public YouTube URL only after an actual upload.
8. Commit only the intended production sources/final evidence. At present the whole new `demo-video/` pipeline is untracked, while the older demo outputs are ignored.
