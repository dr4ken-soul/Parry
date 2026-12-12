# Parry — Gate Decisions

> Decision ledger for the specification gates. Status values: **approved** (user decided),
> **proposed** (implementation detail awaiting review with the documents), **superseded**
> (replaced by a later user decision), **deferred**. No application code is written until the
> user approves the documents and explicitly authorises implementation.

## Intake

- **Project:** Parry (renamed from the working title "Reflex Layer" per the naming convention: one word, abstract-to-meaning).
- **Event:** QNX Global Hackathon (qnx.devpost.com). Submission deadline **2026-12-15 14:00 EST / 20:00 GMT+1**.
- **Category (approved, re-decided 2026-12-12): Robotics & Medical.** See `SUBMISSION.md`.
- **Files read:** 18/18 attached files, every file to its final line. The Terse documents are format examples only; none of their identity or behaviour carries over.
- **Missing from the bundle: `SOURCE_AUDIT_LEDGER.md`** (named as instructed; tools verified independently at install).
- **"Step 3D specification-output requirements":** not present in any attached file; reported, not invented. The spec satisfies the brief's stated output requirements + `FRONTEND_SPEC_TEMPLATE.md` §6–§7.

## Audit note (2026-12-09, user-requested)

The user challenged the first pass as rushed. Confirmed misses, now fixed: navigation question
never asked; per-section composition carried without approval; imagery **visual style** and
**generation method/who** never asked; motion asked only at the character level (no per-surface
map); a motion toggle was proposed against the user's always-on rule. All were raised as
questions (rounds 2–3) and are recorded below. Unresolved gate content is no longer "carried"
silently: anything not explicitly approved is marked **proposed**.

## Gate 0 — Identity fingerprint and design dials

| Decision | Value | Status |
|---|---|---|
| Name | **Parry** (alternatives: Veto, Reflex, Ward) | approved |
| Concept direction | **A "Interception Line"** | approved |
| Design dials | VARIANCE 7 · MOTION **7** · DENSITY 7 | MOTION 4 → **7 superseded** by "full motion map plus richer cinematic motion" |
| Fingerprint | last gate on the actuator wire; live telemetry as imagery; mono-forward; veto beat; every number measured | approved |

## Gate 1 — Product, audience, task, success

| Decision | Value | Status |
|---|---|---|
| Primary audience | Hackathon judges first; robotics safety engineers second | proposed — **BUILT 2026-12-12** (judges-first landing, console, evidence drawer) |
| Primary task | Watch a dangerous command stopped in real time; trust the numbers | proposed — **BUILT 2026-12-12** (veto beat, live feed, measured evidence) |
| Success | Judge verifies QNX evidence and believes every measured claim | proposed — **ACHIEVED 2026-12-12** (QNX 8.0 target measurements published with source and clock) |
| Data truth | No invented metrics; measured or labelled only | approved rule |

## Gate 2 — Platform and product grammar

| Decision | Value | Status |
|---|---|---|
| Platform | Responsive web (Next.js + Tailwind), desktop-first, to 360px | approved (scope) |
| Native side | QNX 8.0 C/C++ on QEMU x86_64 | proposed — **BUILT AND VERIFIED 2026-12-12** (qcc build, booted target, `/dev/parry` devctl PASS) |
| Telemetry | QNX → TCP (hostfwd) → bridge → SSE | proposed — **BUILT 2026-12-12** (host chain exercised; hosted target uses its own SSE route) |
| Charts | Hand-authored SVG | proposed — **BUILT 2026-12-12** (latency histogram and percentile bars are hand-authored SVG) |
| 3D stack | **Blender (authoring) → glTF → three + @react-three/fiber (runtime)** | approved |

## Gate 3 — Information architecture, copy, naming

| Decision | Value | Status |
|---|---|---|
| Routes | `/` · `/console` · `/benchmarks` · `/docs` | approved (scope) |
| Naming | Parry; `/dev/parry` | approved |
| Navigation | **Slim top bar; scrollable link strip on narrow screens; no hamburger** | approved |
| Voice / impact framing | Plain engineering; "why real-time, not just AI" | approved rule |
| Interface copy (H1 etc.) | Written per copy rules in the spec | proposed — **BUILT 2026-12-12** (copy live in the app) |

## Gate 4 — Interaction and UX contracts

| Decision | Value | Status |
|---|---|---|
| Console flow | connect → stream → inspect → scenario → stress | proposed — **BUILT 2026-12-12** (verified by the browser suites) |
| States | offline / connecting / live / replay / empty / error | proposed — **BUILT 2026-12-12** (all states implemented and exercised) |
| Keyboard | ↑↓ feed, Enter opens evidence, Esc closes | proposed — **BUILT 2026-12-12** (keyboard pass verified in the browser suite) |
| Fixtures | REPLAY always labelled | approved rule |
| Signature | Veto beat | approved |
| Row → drawer | Shared expansion (320ms) desktop; sheet mobile | approved (cinematic) |

## Gate 5 — Composition and creative direction

| Decision | Value | Status |
|---|---|---|
| Hero | Live command stream as hero | approved |
| Landing sequence | hero → **3D machine line** → beats → evidence → quick start → footer F1 | approved (sequence) with diagram replaced by 3D per user |
| 3D scene | **Real 3D, done perfectly with the right tools — no SVG, no stand-ins.** Scroll-scrubbed camera journey; machine line: controller → gate → actuator | approved |
| Console layout | Split workbench + right evidence rail / mobile sheet | approved |
| Distinctiveness | Stream-axis grammar; machine-line story; no template skeleton | approved check |

## Gate 6 — Visual system and motion

| Decision | Value | Status |
|---|---|---|
| Colour mode | Dark instrument | approved |
| Type | Mono-forward (IBM Plex Mono + Instrument Sans) | approved |
| Status colours | pass/limit/veto reserved; words always accompany colour | approved rule |
| Motion character | Mechanical console + cinematic story sections | approved |
| Motion policy | **ALWAYS ON for anything. No toggle, no option, nothing disabled — including at OS level.** | approved (user directive; overrides bundle reduced-motion guidance) |
| Motion map | Full map (all surfaces) **plus richer cinematic**: 3D scroll scrub, row→drawer expansion, 320ms page transitions, footer sheen | approved |
| Motion toggle | **Removed from the product entirely** | superseded (was proposed; user rejected) |

## Gate 7 — Assets, imagery, brand

| Decision | Value | Status |
|---|---|---|
| Imagery role | Live data + generated background + generated illustrations | approved |
| Imagery sourcing | **User chooses all imagery; files live in the GitHub repo https://github.com/dr4ken-soul/Parry (`assets/`). Agents find them there and apply FRONTEND_SPEC §11 usage. No separate brief/manifest files** | approved (supersedes all earlier generation-workflow options) |
| Background image | **Machined metal macro** (brushed steel, raking industrial light, graphite tones) | approved |
| Imagery style | **Mixed:** realistic background + technical-plate illustrations | approved |
| Illustration content | **Abstract technical metaphors** (packet at gate / overshoot cone / deflected path) | approved |
| Medium | Generated static images; coded SVG for data viz; Blender for 3D | approved |
| 3D assets | Blender scene authored at build (mine); poster render as fallback | approved |
| Logo | User supplies a file; typeset wordmark until then; placement reserved | approved — **SUPPLIED + VERIFIED 2026-12-09** (`parry-logo.png` + `parry-favicon.png`) |
| No-go | No fabricated metrics, screenshots, device chrome, or marks | approved rule |

## Gate 8 — Technical plan and winning strategy

| Decision | Value | Status |
|---|---|---|
| Stack | Next.js + TS + Tailwind; Node 20+ bridge; QNX SDP 8.0 + QEMU; Python offline training; Blender + R3F for 3D | proposed — **BUILT AND VERIFIED 2026-12-12** (every component installed and exercised) |
| Footer | **F1 giant wordmark + pointer-tracked light sheen + facts plate + honesty line + legal** (researched 2026 pattern) | approved |
| Submission category | **Robotics & Medical** — "real-time applications where timing, safety, or reliability is critical" — which is what Parry is: a 3-DOF arm guard with per-joint position/velocity limits, a workspace radius, a minimum obstacle distance and a payload limit, fail-closed on non-finite input, with `ClockCycles()` timing and `SCHED_SPORADIC` scheduling. The earlier choice was Low-level Software, whose description names the QNX Driver Development Kit; Parry is built with the SDP 8.0 toolchain on the standard resource-manager framework, so that wording did not match the build | **changed 2026-12-12 after review of the official rules** — judging criteria are identical across categories, and the two bonus prizes are category-independent. Rationale and the alternate Low-level Software paragraph are in `SUBMISSION.md` |
| Two categories in one entry | Not allowed: the rules state "Each Entrant must select one (1) of the following categories on the submission form". Multiple submissions are permitted only if each "must be unique and substantially different", so filing the same project twice is not a valid second entry. The low-level angle is therefore carried by the category-independent Best Use of QNX-Specific Technologies prize (which names resource managers) and by the submission's evidence of QNX use, not by a second entry | approved — **single category: Robotics & Medical** |
| Codelab | Mandatory deliverable | approved rule |
| Submission evidence | Name exact QNX APIs; "why real-time, not just AI" framing | approved rule |
| Hosted demo target | The deployed app may run the guard itself so any visitor can drive scenarios: compiled native `parry_sim` when the platform can execute it, otherwise a TypeScript port proven identical to the native C guard. The active engine is always named and is never presented as QNX | approved — **BUILT AND VERIFIED 2026-12-11** (`lib/native-guard.ts`, `tests/guard-parity.test.ts`, `scripts/browser-server-target.mjs`) |
| Demo target engine selection | Chosen by an execution probe, never by file presence | approved rule |
| QNX 8.0 scheduling claim | QNX OS 8.0 does not support adaptive partitioning; the target uses sporadic/priority scheduling and the repository says so plainly | approved — no APS claim anywhere |
| QNX build in CI | A GitHub Actions workflow installs the licensed SDP, verifies the published installer checksum, builds with `qcc`, generates the QEMU image, boots it and captures the target measurements | approved — **BUILT AND VERIFIED 2026-12-12** (`.github/workflows/qnx-build.yml`) |
| Bonus prize entries | Best Codelab/Tutorial ($3,500) — the codelab does not have to relate to the project; Best Use of QNX-Specific Technologies ($3,500) — the rules name resource managers, microkernel messaging, real-time services and startup/boot customization | approved — entered with the submission (see `SUBMISSION.md`) |

## Guidance applied (principles, recipes, patterns — and why)

- **COMPOSITION_RECIPES:** 17 task workbench (console), 18 browse→detail (decision inspection), 19 operations overview, 10 metrics as evidence, 24 mobile bottom sheet, 16 closing action/footer scene (F1 adapts its closing-statement logic with the researched giant-wordmark pattern).
- **INTERACTION_MOTION_PLAYBOOK:** one authoritative state model (decision ID → drawer/highlight/URL); signature-animation contract for the veto beat; scroll-scrub rules for the 3D track (documented progress mapping, native scrolling preserved, lifecycle ownership); lifecycle rules for the R3F canvas (dispose, pause offscreen/hidden — performance rules, not user settings).
- **IMAGEGEN_SKILL:** five image jobs separated; A1 is a true background (copy-safe, crop-safe); beats are foreground illustrations labelled `Illustration`; product proof is real captures only.
- **TOOLING_AND_ASSETS_GUIDE:** Three.js/Blender guidance followed for the 3D pipeline (compatible glTF, dispose, DPR cap, DOM labels remain semantic, poster fallback).
- **FRONTEND_SKILL / UI_UX_INTERACTION_GUIDE:** copy rules; icons hand-authored SVG; states before surfaces; keyboard paths; contrast pairs.
- **DESIGN_TRENDS_SKILL:** quiet utility for the console; sensory material/spatial depth (2026 signal) expressed through real 3D and material light in the story sections.
- **CREATIVE_DIRECTION_PLAYBOOK §8 anti-template:** monochrome test passed; no left-copy/right-art hero; no flat diagram pretending to be depth; no effect without a product job.

## Open items

1. **Logo & favicon** — **RESOLVED 2026-12-09**: `parry-logo.png` (white angular P mark,
   1254×1254 RGBA — header, footer) and `parry-favicon.png` (white guard glyph on dark chip,
   1254×1254 — favicon; user supplied a dedicated favicon, so no derived variant needed) in
   the GitHub repo. Both verified. Favicon downscale variants at build (no design change).
2. **Benchmark artifacts** — **RESOLVED 2026-12-12**: three measured runs are committed —
   `bench/results.json` (Linux baseline, `CLOCK_MONOTONIC`), `bench/results-qnx.json` and
   `bench/results-qnx-sched.json` (QNX 8.0 target, `ClockCycles`). Every published figure is
   read from one of them; nothing is invented.
3. **Step 3D document** — attach if it exists, for reconciliation.
4. **Imagery** — **A1–A4 SUPPLIED and VERIFIED 2026-12-09** at
   https://github.com/dr4ken-soul/Parry/tree/main/assets (canonical names per FRONTEND_SPEC
   §11, all `.jpg`, all 2688×1512 = 16:9): `a1-hero-metal-macro.jpg` (seam, raking light and
   quiet left zone intact), `a2-beat-read-gate-capsule.jpg`,
   `a3-beat-predict-trajectory-cone.jpg` (reframed to dark field — consistent with A2/A4),
   `a4-beat-decide-arrow-deflection.jpg`. All pass acceptance checks. Logo also supplied
   (item 1). `a5`/`a6`/`a7` are built and present in `assets/`.
   Usage only per FRONTEND_SPEC §11.
