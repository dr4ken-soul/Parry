# Parry — Frontend Specification

> **IMPLEMENTED SPECIFICATION — BUILT AND AUDITED 2026-12-12.** Gates 0–8 are recorded in
> `GATE_DECISIONS.md` (including the post-audit additions of 2026-12-09). Statement types:
> **[U]** user-provided · **[D]** decision (gate-approved) · **[P]** proposed implementation
> detail · **[A]** assumption · **[R]** research-backed. Every criterion in §11 was checked
> against the running app, the browser suites and the committed evidence.
> Note: the "Step 3D specification-output requirements" named in the brief were not present in
> the attached bundle; the output requirements stated in the brief and
> `FRONTEND_SPEC_TEMPLATE.md` §6–§7 are applied instead (reported in `GATE_DECISIONS.md`).

## 1. Metadata

- **Project:** Parry. **Date:** 2026-12-09 (rev 2, post-audit). **Status:** Built and verified; audited 2026-12-12.
- **Target:** responsive web (Next.js App Router + Tailwind). Desktop-first console, full
  mobile to 360px. **[D]**
- **Out of scope:** accounts, analytics, hardware demo (Raspberry Pi 5 optional later),
  photography (stock), video backgrounds.
- **Event:** QNX Global Hackathon. Deadline 2026-12-15 14:00 EST. Category: **Robotics &
  Medical** (changed 2026-12-12 after review of the official rules — see `SUBMISSION.md`). **[D]**

### Decided inputs that shape this spec

| Item | Value | Type |
|---|---|---|
| Name | Parry (device node `/dev/parry`) | [D] |
| Direction | A "Interception Line" — live telemetry as hero and imagery | [D] |
| Dials | VARIANCE 7 / MOTION **7** (superseded 4 by the "full map + richer cinematic" decision) / DENSITY 7 | [D] |
| Scope | landing + console + benchmarks + docs | [D] |
| Hero | live command stream (REPLAY-labelled when offline) | [D] |
| Colour | dark instrument | [D] |
| Type | mono-forward: IBM Plex Mono leads, Instrument Sans prose | [D] |
| Imagery role | live data + generated art (background + illustrations) | [D] |
| Imagery method | **User chooses all imagery; chosen files live in the project GitHub repo (`assets/`). Agents find them in the repo and apply §11 usage. No separate brief/manifest files** | [D] |
| Background image | machined metal macro, realistic style, hero only | [D] |
| Illustrations | abstract technical metaphors, technical-plate style | [D] |
| 3D diagram | Blender → glTF → React Three Fiber runtime; scroll-scrubbed camera journey; machine-line scene | [D] |
| Navigation | slim top bar; scrollable link strip on narrow screens | [D] |
| Footer | F1 giant wordmark + pointer-tracked light sheen + facts plate + honesty line | [D] |
| Logo | user-supplied (`parry-logo.png` + `parry-favicon.png`); typeset wordmark only if missing | [D] |
| Motion | **always on, for anything. No toggle, no option, nothing disabled — including at OS level (user directive).** Full motion map + cinematic | [D] |

## 2. Product and user task

- **Purpose:** intercept every robot motion command at `/dev/parry`, predict its physical
  outcome with a small learned model, and pass, reshape, or veto it within a measured latency
  budget on QNX 8.0. **[D]**
- **Primary user:** hackathon judge first; robotics safety/integration engineer second. **[D]**
- **Primary task:** watch a dangerous command get stopped in real time and believe the numbers.
  **[D]**
- **Success outcome:** the judge sees a veto event live, reads measured latency evidence, and
  verifies named QNX mechanisms. **[D]**
- **Constraints:** every figure measured or labelled; REPLAY data always labelled; no invented
  metrics, marks, or screenshots; motion always runs. **[D]**

### Fingerprint (§0C)

```text
User and task:        trust a safety layer acting in microseconds; see it intervene, verify it
Metaphor:             the last gate on the actuator wire. Each command is an impulse; the guard
                      reads it and lets it pass, turns it aside, or stops it cold
Composition:          one interception axis: the decision stream flows through a gate band;
                      evidence hangs off the stream; the 3D machine line carries the story
Information rhythm:   dense telemetry, hairline separation, motion at decisions and story beats
Image role:           live telemetry is the imagery; 3D scene + generated metal background +
                      technical-plate illustrations support; real captures as product proof
Type character:       IBM Plex Mono for data/stream/labels/numerals (tabular); Instrument Sans
                      for prose and display
Interaction signature: the veto beat — a command turned aside at the gate band, evidence
                       opening in place
Motion character:     mechanical and precise in the console; cinematic in the story sections;
                      always running, never disableable
Constraints:          QNX 8.0 real deployment; status colours reserved for pass/limit/veto
```

### Journey

```text
/ (REPLAY or live hero) → scroll the 3D machine line → read the story → Open the console
console: status Live → feed fills → veto lands (veto beat) → open evidence → run scenario
   → stress toggle → partitions hold → /benchmarks → /docs → codelab
console (hosted): REPLAY by default → switch on "Run the server target" → status Live with
   the engine named → run any scenario → real veto → stress toggle → same journey
```

### Routes

| Route | Entry | Direct link | Back | State kept |
|---|---|---|---|---|
| `/` | public | yes | normal | hero source (live/replay) |
| `/console` | public | `?d=<seq>` for a decision | normal | selection, filters, stream |
| `/benchmarks` | public | yes | normal | — |
| `/docs` | public | `#anchors` | normal | anchor |

## 3. Creative direction

- **Concept:** the last gate on the actuator wire. The product's own decision stream is the
  hero; the machine line is told in real 3D; the footer closes with a lit brand mark. **[D]**
- **Why it fits:** the value is a real-time verdict; showing the stream of verdicts proves it,
  and the scrubbed 3D journey shows *where* it happens without a flat diagram.
- **Trend signal:** "quiet utility and information craft" for the console; sensory material
  and spatial depth (2026 signal) for the story sections, expressed through real 3D and
  material light rather than effects. **[R: DESIGN_TRENDS_SKILL]**
- **Avoid:** flat diagrams dressed as depth, feature-card decks, gradient soup, neon glow,
  floating capsule nav, testimonial bands, invented proof, half-built 3D (flat stand-ins,
  screenshot fakes). **[D]**
- **Restraint:** the cinematic budget is spent on the 3D journey, the veto beat, and the
  footer sheen. Console motion stays mechanical and brief.
- **Distinctiveness check (monochrome, imagery hidden):** the console reads as a command wire
  with a gate band and verdict words; the landing reads as a machine line you travel along.
  No generic template skeleton underneath.

## 4. Platform and design system

- **Platform:** web, desktop-first; keyboard and pointer; touch supported to 360px.
- **Framework:** Next.js App Router + TypeScript + Tailwind. **[P]** (verified at install).
- **3D stack:** Blender (modeling/materials/lighting, system install from blender.org) →
  glTF/GLB export → `three` + `@react-three/fiber` (runtime). Drei helpers only where needed
  (e.g. `useGLTF`, `Html`), imported individually. **[D: real 3D pipeline, no stand-ins]**
- **Fonts:** IBM Plex Mono (400/500) + Instrument Sans (400/500/600), Google Fonts
  stylesheet in the root document; `system-ui`/`ui-monospace` fallbacks. **[P]**
- **Navigation:** fixed slim top bar (brand + 4 route links); narrow screens: horizontally
  scrollable link strip, no hamburger, no drawer. **[D]**

### Design tokens

```css
:root {
  --bg:        #0A0D10;  --surface:   #0E1318;  --surface-2: #141B22;  --surface-3: #1B242D;
  --ink:       #EAF0F4;  --ink-soft:  #A7B2BB;  --ink-muted: #6D7A84;
  --line:      rgba(234,240,244,0.10);  --line-strong: rgba(234,240,244,0.26);
  --pass:      #3DDC84;  --limit: #F2B33D;  --veto: #FF5C5C;   /* verdicts only */
  --field:     rgba(234,240,244,0.04);                          /* instrumentation */
  --font-mono: 'IBM Plex Mono', ui-monospace, monospace;
  --font-sans: 'Instrument Sans', system-ui, sans-serif;
  /* spacing, 8px base */
  --s-1:8px; --s-2:16px; --s-3:24px; --s-4:32px; --s-5:48px; --s-6:64px; --s-7:96px;
  /* motion — always on; no reduced-motion branch exists by user directive */
  --dur-fast:120ms; --dur-base:200ms; --dur-drawer:240ms; --dur-slow:320ms;
  --dur-cine:480ms; --dur-beat:560ms;
  --ease-out:cubic-bezier(.16,1,.3,1); --ease-inout:cubic-bezier(.65,0,.35,1);
  /* footer sheen */
  --sheen-x: 50%; --sheen-y: 20%;
}
@property --sheen-x { syntax: '<percentage>'; inherits: true; initial-value: 50%; }
@property --sheen-y { syntax: '<percentage>'; inherits: true; initial-value: 20%; }
```

Density 7/10: 8px grid, feed rows 56px, table rows 48px, controls 40px (compact) / 48px
(primary). Content max width 1280px; prose measure `68ch`.

### Type roles

| Role | Class |
|---|---|
| Display (H1) | `font-[family-name:var(--font-sans)] text-[32px] font-semibold leading-[1.08] tracking-[-0.02em] md:text-[44px]` |
| Section (H2) | `font-[family-name:var(--font-sans)] text-[20px] font-semibold leading-[1.25] md:text-[24px]` |
| Body | `font-[family-name:var(--font-sans)] text-[16px] leading-[1.6] text-[var(--ink-soft)]` |
| Small | `text-[14px] leading-[1.5] text-[var(--ink-soft)]` |
| Meta label | `font-[family-name:var(--font-mono)] text-[11px] leading-[1.4] uppercase tracking-[0.12em] text-[var(--ink-muted)]` |
| Data | `font-[family-name:var(--font-mono)] text-[13px] leading-[1.45] tabular-nums text-[var(--ink)]` |
| Numeral display | `font-[family-name:var(--font-mono)] text-[40px] font-medium leading-[1] tracking-[-0.02em] tabular-nums md:text-[52px]` |
| Giant wordmark | `font-[family-name:var(--font-mono)] font-medium uppercase leading-[0.92] tracking-[0.02em] text-[clamp(64px,18vw,220px)]` + sheen recipe below |
| Wordmark (nav) | `font-[family-name:var(--font-mono)] text-[13px] font-medium uppercase tracking-[0.24em] text-[var(--ink)]` |

### Recipes (exact classes)

| Element | Classes |
|---|---|
| Shell | `mx-auto w-full max-w-[1280px] px-4 md:px-6 lg:px-8` |
| Page | `relative min-h-dvh bg-[var(--bg)] text-[var(--ink)] antialiased font-[family-name:var(--font-sans)]` |
| TopBar | `fixed inset-x-0 top-0 z-40 h-14 border-b border-[var(--line)] bg-[var(--bg)]/85 backdrop-blur-md` |
| Panel | `rounded-[2px] border border-[var(--line)] bg-[var(--surface)]` |
| PrimaryButton | `inline-flex h-12 items-center justify-center gap-2 rounded-[2px] bg-[var(--ink)] px-5 text-[14px] font-medium text-[var(--bg)] transition-colors duration-[120ms] hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ink)] disabled:bg-[var(--surface-3)] disabled:text-[var(--ink-muted)]` |
| SecondaryButton | `inline-flex h-12 items-center justify-center gap-2 rounded-[2px] border border-[var(--line-strong)] px-4 text-[14px] text-[var(--ink)] transition-colors duration-[120ms] hover:border-[var(--ink-soft)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ink)]` |
| Chip (verdict) | `inline-flex items-center gap-1.5 rounded-[2px] border px-2 py-1 font-[family-name:var(--font-mono)] text-[11px] uppercase tracking-[0.1em]` + one of `border-[color-mix(in_srgb,var(--pass)_40%,transparent)] text-[var(--pass)]` / `…var(--limit)…` / `…var(--veto)…`; always includes the verdict word |
| GateBand | `sticky top-14 z-20 flex items-center justify-between gap-4 border-y border-[var(--line-strong)] bg-[var(--bg)]/95 px-4 py-2.5 backdrop-blur-md` |
| FeedRow | `relative grid w-full grid-cols-[64px_minmax(0,1fr)_auto] items-center gap-3 border-b border-[var(--line)] px-3 py-3 text-left transition-colors duration-[120ms] hover:bg-[var(--surface-2)] focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[var(--ink)] data-[selected=true]:bg-[var(--surface-2)]` with verdict left-rule `data-[decision=pass]:border-l-2 data-[decision=pass]:border-l-[var(--pass)]` (limit/veto variants) |
| EvidenceDrawer (desktop) | `hidden lg:block lg:sticky lg:top-[136px] lg:max-h-[calc(100dvh-160px)] lg:overflow-y-auto rounded-[2px] border border-[var(--line)] bg-[var(--surface)] p-5` |
| EvidenceSheet (mobile) | `fixed inset-x-0 bottom-0 z-50 max-h-[72dvh] overflow-y-auto rounded-t-[2px] border-t border-[var(--line-strong)] bg-[var(--surface)] p-5 pb-[calc(20px+env(safe-area-inset-bottom))]` |
| StatCell | `flex flex-col gap-1 border-l border-[var(--line)] pl-3` + meta label + `font-[family-name:var(--font-mono)] text-[18px] tabular-nums` |
| OfflineStrip | `flex items-center gap-2 border-b border-[color-mix(in_srgb,var(--limit)_35%,transparent)] bg-[color-mix(in_srgb,var(--limit)_10%,transparent)] px-4 py-2 text-[13px] text-[var(--limit)]` |
| Divider | `h-px w-full bg-[var(--line)]` |
| GiantWordmark (footer) | `select-none font-[family-name:var(--font-mono)] font-medium uppercase leading-[0.92] tracking-[0.02em] text-[clamp(64px,18vw,220px)] bg-[radial-gradient(120%_170%_at_var(--sheen-x)_var(--sheen-y),#F7FAFC_0%,#A7B2BB_30%,#39434C_68%,#20272E_100%)] bg-clip-text text-transparent transition-[--sheen-x,--sheen-y] duration-[300ms] ease-out` |
| FactsPlate | `grid grid-cols-2 gap-px border border-[var(--line)] bg-[var(--line)] md:grid-cols-4` cells `bg-[var(--surface)] px-4 py-3` with meta label + data value |

### Icons and brand

- **Icons:** hand-authored inline SVG only, 1.5px stroke, round caps, 16/20px,
  `currentColor`. No icon package, no emoji, no typed glyphs. Icon-only controls carry
  `aria-label`; decorative icons `aria-hidden="true"`. **[D]**
- **Brand:** user-supplied `assets/parry-logo.png` (white angular P mark, 1254×1254 RGBA,
  transparent) **[D]**. Placement: header slot
  `h-8 w-auto max-w-[160px] object-contain`; footer slot in the F1 top row at `h-8`. Favicon:
  `assets/parry-favicon.png` (user-supplied guard-glyph chip). While the file is missing, the typeset wordmark renders in the same slots
  (`font-[family-name:var(--font-mono)] text-[13px] font-medium uppercase tracking-[0.24em]`).
  Never invent, trace, generate, or approximate a mark. Both files have arrived (2026-12-09);
  match placement to this spec. **[P: exact
  placement table finalises at build]**

### Layer order (z-index map)

`z-0` page field · `z-10` content (3D canvas in its own section stacking context) · `z-20`
gate band / sticky headers · `z-40` top bar · `z-50` evidence sheet/dialog · `z-60`
confirmation dialog · `z-70` urgent live region. One focus trap at a time; Esc closes the
topmost surface and returns focus to its trigger.

## 5. Information architecture and screens

```text
Parry
├── /              Landing: hero stream, 3D machine line, beats, evidence, quick start
├── /console       Live: gate band, feed, evidence, latency, partitions, scenarios
├── /benchmarks    Measured: method, QNX vs Linux results, reproduce link
├── /docs          Build & run, /dev/parry API, integration, codelab
└── footer (F1)    Giant wordmark + sheen, facts plate, honesty line, legal
```

## 6. Page and screen specifications

### 6.1 Shell

- **TopBar:** wordmark/logo slot (links `/`), route links `Console · Benchmarks · Docs` in
  `font-[family-name:var(--font-mono)] text-[12px] uppercase tracking-[0.12em]`, active route
  `text-[var(--ink)]` + 2px bottom rule, inactive `text-[var(--ink-muted)] hover:text-[var(--ink-soft)]`.
  Narrow screens: link group `overflow-x-auto`, never a hamburger.
- **Skip link** first in DOM: `sr-only focus:not-sr-only` to `#main`.
- **OfflineStrip** (console surfaces when bridge offline): exact copy
  `Bridge offline. Showing replay data from <run_date> run.` with `<run_date>` from the fixture
  header. Never implied to be live.

### 6.2 `/` Landing

**Hero (live stream as hero) [D].** Grid `grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,520px)]`:

1. **Left:** eyebrow `PARRY · QNX 8.0` (meta label), H1 `Every command gets one last look.`
   (max-w-[20ch]), body: `Parry is a motion-safety guard for QNX 8.0. It reads each command
   before the actuator does, and passes it, reshapes it, or stops it cold.` CTAs: Primary
   `Open the console`, Secondary `Read the docs`.
2. **Right:** live stream card panel (`Panel` + GateBand + 5 most recent decisions) — real
   telemetry when connected, REPLAY-labelled fixture otherwise. Status badge `LIVE`/`REPLAY`.
   **This panel is the hero proof.**
3. **Background:** asset A1 (user-chosen machined-metal macro) at `opacity-[0.18]`,
   `aria-hidden`, `object-cover` with the quiet copy zone kept clear; flat `--bg` fallback.

**3D machine line — "Where Parry sits" [D: real 3D, not SVG].** A scroll-scrubbed camera
journey through the pipeline (H2 `Where Parry sits`):

- **Track:** `relative h-[220vh] md:h-[240vh]`; **stage:** `sticky top-14
  h-[calc(100dvh-56px)] overflow-hidden`.
- **Canvas:** React Three Fiber (`absolute inset-0`), scene built in **Blender** (controller
  module → gate frame labelled `/dev/parry` → actuator head on one rail; command packets
  travel the rail; one packet deflects at the gate with a `--veto`-tinted marker). Materials:
  brushed dark metal matching A1, raking light; one accent light at the gate.
- **Scrub contract:** scroll progress 0→1 across the track maps to the camera spline
  (controller wide shot → gate close-up → actuator finish); reversible; native scrolling is
  preserved (no scroll-jacking); progress ticks show the three stages.
- **DOM label layer** over the canvas (meta font, `pointer-events-none`): `CONTROLLER`,
  `GATE · /dev/parry · predict → decide`, `ACTUATORS`, fading in at their scroll stages
  (200ms, `--ease-out`).
- **Text alternative** (screen readers + no-WebGL): an ordered list beneath the track
  describing the three stages; the fallback renders the Blender poster (asset A6) in the same
  frame with the same labels.
- **Lifecycle:** rAF paused when the section is offscreen or the tab hidden (performance rule,
  not a user setting); `devicePixelRatio` capped at 1.75; GLB disposed on unmount; resize
  observer updates the camera; WebGL context loss swaps to poster A6 and logs a defect.

**How it works, three beats** (H2 `Three questions, one gate`), feature-sequence composition,
alternating anchor. Each beat: technical-plate illustration (assets A2–A4, caption
`Illustration`) + heading + 2 sentences:
1. `Read` — `Each command arrives with the joint state. Parry reads both, at the message layer.`
2. `Predict` — `A small learned model estimates the physical outcome: overshoot, collision risk.`
3. `Decide` — `Pass, reshape, or veto. The verdict and its measured latency go to the console.`

**Evidence teaser** (H2 `Measured, not promised`): StatCells fed from `bench/results.json`:
`Guard overhead p99.9` (ns), `Control loop under stress`, `Model forward pass WCET` (ns). If
the file is absent: `Measurement pending first run` in each cell; section note `Figures appear
after the first harness run. Nothing on this site is estimated.` **[D: no invented numbers]**

**Quick start** (H2 `Run it yourself`): 3 numbered steps (Get QNX SDP 8.0 free via QNX
Everywhere · Boot the demo image in QEMU · Watch the guard work in the console) + Secondary
`Open the docs`.

### 6.3 `/console` — live workbench [layout approved]

Layout `grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(360px,420px)]`:
left = gate band + feed + scenario runner; right = evidence (drawer/sheet) + latency +
partitions. StatusStrip above both columns (`Bridge · Target · Partitions`, status words with
dots). GateBand carries live counts + filter chips + `REPLAY` badge when applicable. FeedRows
(newest first, ring buffer 2,000) show seq, verdict Chip, summary with reason code, measured
latency. EvidenceDrawer (desktop sticky rail) / EvidenceSheet (mobile) show measured latency
(numeral display, µs), reason gloss, predicted overshoot mini-bars, risk, raw JSON
`<details>`, partition budget. LatencyHistogram: SVG bars + percentile row + text table in
`<details>`. PartitionPanel: guard/sim/hog bars + Stress switch (`role="switch"`).
ScenarioRunner: four scenarios with Run buttons; results append to the feed.

**Server target switch (public deployment):** above the StatusStrip, a `role="switch"` labelled
`Run the server target` lets any visitor start a guard that runs on the server itself, so the
scenario runner and the CPU-stress switch are usable without a local QNX target. The status strip
then names the active engine (`host-simulator (native C guard)` or
`server-guard (TypeScript port of the native C guard)`), and a strip states plainly that this is
SERVER LIVE and **not** a QNX target. The TypeScript engine is proven equivalent to the native C
guard by `tests/guard-parity.test.ts`. REPLAY stays the default and stays labelled.

**Count-up rule (binding):** numerals animate only for the run clock and live event counters.
Verified measurements render final values on arrival. **[D: an interpolated measurement is a
fabrication]**

### 6.4 `/benchmarks`

Single column `max-w-[820px]`. H1 `What the guard actually costs`. Method paragraph
(`ClockCycles()` on QEMU x86_64 vs `clock_gettime` baseline, sample counts). Results table
(48px rows) from `bench/results.json` with generated date. Two SVG histograms (QNX vs Linux).
Reproduce section links `/docs#bench`. Empty state: `No measured run on record yet`.

### 6.5 `/docs`

Prose measure `68ch`, H2 anchors: `Build and run` (QNX Everywhere, QEMU x86_64, qcc; exact
commands), `The /dev/parry API` (devctl table + reason-code glossary), `Integration`
(fd swap contract), `Benchmarks` (`#bench`), `Codelab` (title: `Build a device-class safety
guard on QNX 8.0`).

### 6.6 Footer — F1 Giant wordmark [D]

Structure (all routes, `border-t border-[var(--line)]`, top padding 96px, bottom 48px):

1. **Slim row:** wordmark/logo slot (left) + route links + `GitHub` (right),
   `flex items-center justify-between`, links in meta font.
2. **Giant wordmark band:** `PARRY` in the GiantWordmark recipe. Pointer-tracked light sheen:
   a `pointermove` handler on the footer writes `--sheen-x`/`--sheen-y` (0–100%) as the
   pointer's position within the wordmark box; the registered custom properties transition
   over 300ms so the light glides. Resting state `50% 20%` (top-lit, intentional without a
   pointer; touch devices keep the resting light). The light is a raking highlight in the
   metal palette — ties to A1. **Motion always runs; there is no toggle anywhere in the
   product.**
3. **Facts plate** (FactsPlate recipe): `TARGET · QNX 8.0 / QEMU x86_64` · `GUARD NODE ·
   /dev/parry` · `LICENCE · MIT` · `STATUS · every figure measured`.
4. **Honesty line** (small, `text-[var(--ink-muted)]`): `Every figure on this site is
   measured. Replay data is labelled.`
5. **Sub-footer** (thin, `border-t border-[var(--line)] pt-5`): `© {current year} Parry ·
   Built for the QNX Global Hackathon` (year computed at render, never hardcoded) + MIT.

Mobile: giant wordmark scales via `clamp()`; facts plate `grid-cols-2`; rows stack; targets
≥44px. No newsletter, no slogan, no back-to-top.

## 7. Interactions, states, motion

### Interaction table

| Element | Input | Change | Feedback | Reverse | Alternative |
|---|---|---|---|---|---|
| Feed row | click / Enter | `?d=<seq>` selected | row highlight + drawer (shared expansion, below) | Esc/Close | keyboard row nav |
| Feed nav | ↑ / ↓ | selection moves | highlight | — | Tab reaches the feed |
| Filter chips | click | feed filtered | counts update | `All` | keyboard |
| Stress toggle | click / Space | control POST | switch + hog bar grows | toggle off | keyboard |
| Scenario Run | click | scenario starts | `Running` + elapsed | `Stop` | keyboard |
| Server target switch | click / Space | stream switches to the hosted guard | switch + SERVER LIVE strip + engine name in the status strip | switch off → REPLAY | keyboard |
| 3D stage | scroll (native) | camera scrub | camera + labels track progress | scroll back | text alternative list |
| Footer sheen | pointer move | light tracks pointer | gradient glides 300ms | pointer leave → resting | static resting state on touch |
| Route links | click / Enter | navigation | cinematic content transition (below) | back | standard |

### State inventory

| Flow | Empty | Loading | Success | Error / offline |
|---|---|---|---|---|
| Stream | `Waiting for decisions` | `Connecting` | rows fill | OfflineStrip + REPLAY |
| Server target | switch off → REPLAY | switch on → `Connecting` | `SERVER LIVE` strip + engine name + live rows | engine unavailable → REPLAY |
| Evidence | `Select a decision` | — | drawer content | `Data unavailable` |
| Latency | `Waiting for samples` | — | histogram + percentiles | — |
| Scenarios | — | `Running` + elapsed | result row | `failed` + cause |
| 3D scene | poster A6 while GLB loads | staged | scrub live | poster A6 on WebGL failure |
| Benchmarks | `No measured run on record yet` | build-time import | table + histograms | — |

Stale-response guard: `seq` monotonic; lower-seq events dropped. Reconnect keeps the buffer.

### Motion — ALWAYS ON (user directive)

**There is no reduced-motion mode, no toggle, and no OS-level branch. Every motion below runs
unconditionally.** The safety policy is design-level: all motion is short (≤560ms except the
user-paced scrub), small (≤16px DOM travel), interruptible, and free of flashing, strobing,
spinning, or zoom-triggers. Playwright states, scroll scrubbing, and pointer-driven light are
user-paced by nature. Every motion plays on every mount (no session dedupe, no once-only
flags).

| Motion | Purpose / trigger | Values | Timing / easing |
|---|---|---|---|
| **Veto beat (signature)** | decision `limit`/`veto` lands on gate band | gate marker `translateX 0→12px→0` (120ms out `--ease-out`, 440ms back `--ease-inout`); verdict colour flip; evidence auto-opens | 560ms total |
| Decision arrival | new feed row | `translateY(-8px)→0`, `opacity 0→1` | 200ms, `--ease-out` |
| **Row → drawer expansion (cinematic)** | row activation (desktop) | shared expansion: row's rect animates into the drawer box (`clip-path`+fade of contents) | 320ms, `--ease-inout` |
| Drawer / sheet open | row activation | desktop per above; mobile sheet `translateY(16px)→0` + fade | 240ms, `--ease-out` |
| Drawer close | Esc / Close | reverse | 160ms |
| **3D scroll scrub (cinematic)** | scroll across the 220vh track | camera spline 0→1 with scroll; labels fade at stage thresholds | user-paced, reversible |
| 3D packets | ambient scene motion | packets travel the rail continuously; gate marker pulses gently (opacity 0.7↔1, 1.6s loop) | continuous |
| Hero vignette | every landing mount | 3 REPLAY decisions arrive (200ms each) with a veto beat on the third | ~1.8s |
| Section reveals | section enters viewport | group `opacity 0→1` + `translateY(8px)→0`; 60ms stagger within a group | 240ms, `--ease-out` |
| **Page/section transition (cinematic)** | route change | content region `opacity 0→1` + `translateY(6px)→0` | 320ms, `--ease-out` |
| Beats illustrations | beat enters viewport | `translateX(±12px)→0` from its side + fade | 280ms, `--ease-out` |
| Evidence teaser | enters viewport | hairlines `scaleY 0→1` (origin top); numerals final on arrival | 200ms |
| Quick start | enters viewport | 3 steps fade+rise, 80ms stagger | 200ms |
| Histogram newest bucket | new sample | bucket colour fades to rest | 320ms |
| Status dots | state change | colour transition | 120ms |
| Reconnecting pulse | while `reconnecting` | dot `opacity 1→0.4→1` loop | 1.2s loop |
| Footer sheen | pointermove | `--sheen-x/--sheen-y` glide | 300ms, `--ease-out` |
| Press states | pointer down | colour only | 120ms |
| Errors / offline strip | state change | slide down 8px + fade | 200ms |
| Scenario completion | run ends | result row arrival + `SCENARIO` tag fade | 200ms + 120ms |

No element waits on animation before accepting input; every transition is interruptible and
retargets from the current rendered position.

## 8. Responsive and adaptive behavior

| Context | Layout | 3D / media | Must stay visible |
|---|---|---|---|
| 360–479px | one column; evidence as bottom sheet; beats stack (image above copy) | 3D track `h-[170vh]`; camera path simplified (wider FOV); poster fallback if WebGL unavailable | headline, stream card, `Open the console` |
| 480–767px | same, wider gutters | same | same |
| 768–1023px | console columns collapse to one; drawer becomes sheet | full scrub | feed + status |
| ≥1024px | hero split; console split with sticky drawer `top-[136px]` | full cinematic scrub | gate band + evidence |
| Short viewport (`max-height:640px`) | hero `pt-16`; drawer `max-h-[60dvh]`; 3D labels shrink to stage name only | — | feed + status |
| 200% zoom | one column, no clipping | poster or scaled canvas | all content |

Horizontal scrolling only inside `<pre>` blocks and raw JSON `<details>`, each with a fade
affordance. Footer wordmark scales with `clamp()`; facts plate collapses `4→2` columns.

## 9. Accessibility

- Semantic landmarks; one `h1` per route; skip link; visible 2px focus ring on every control.
- Keyboard-only completion of every flow (navigate → inspect → scenario → toggles). The 3D
  scrub needs no keys (native scroll); its text alternative is always in the DOM.
- Verdicts are always a word (and a chip), never colour alone; status dots always paired with
  status words.
- Live region: polite summary announcements (`3 new decisions, 1 veto`), not every row.
- Charts and the 3D scene have text equivalents (`<details>` tables; ordered-list scene
  description). The WebGL-failure poster carries the same labels.
- Focus management: drawer/sheet open moves focus to its heading; close returns to the row.
- Contrast pairs measured and recorded at build: default, hover, focus, disabled, pass, limit,
  veto on `--surface` and `--bg`; footer sheen text contrast verified at resting and mid-sheen
  positions (WCAG 2.2 AA). **[P: measured during the polish pass]**
- **Motion:** per the user's directive, motion runs always and no reduced-motion branch exists
  anywhere in the product. This is a recorded user decision that overrides the bundle's
  reduced-motion guidance. Mitigation is design-level (short, small, interruptible, no
  flashing/spinning/zoom effects; scrub and sheen are user-paced).
- Touch targets ≥44px; feed rows ≥56px.

## 10. Technical approach

| Item | Decision | Licence |
|---|---|---|
| Framework | Next.js App Router, React, TypeScript | MIT |
| Styling | Tailwind + token layer above | MIT |
| 3D runtime | `three` + `@react-three/fiber` (+ individual `@react-three/drei` helpers only where used) | MIT |
| 3D authoring | Blender (blender.org, version pinned at build) → glTF/GLB | GPL (tool; exported assets are ours) |
| Transport | SSE via bridge; control via POST | — |
| Charts | hand-authored SVG | — |
| Motion | CSS/WAAPI + rAF for the scrub and sheen | — |
| Fonts | Google Fonts: IBM Plex Mono, Instrument Sans (SIL OFL) | OFL |
| Images | user-supplied in the GitHub repo `assets/` (A1–A4, logo, favicon); A7 derived at build | user-supplied |
| Tests | vitest: schema validation, percentile math, REPLAY labelling | MIT |

No chart library, icon package, component registry, video tool, MCP, or agent skill. No
secrets in the frontend.

## 11. Asset briefs

| Asset | Role | Subject / style | Composition / crop | Source & fallback |
|---|---|---|---|---|
| A1 hero atmosphere | background | machined metal macro: brushed steel/aluminium, raking low industrial light, graphite tones. Realistic macro look. No text, no logos, no robots | **16:9** (user-reframed source); quiet zone over hero copy; `object-cover`, mobile crop centred on texture | user-sourced `a1-hero-metal-macro.jpg` (repo `assets/`); fallback flat `--bg` |
| A2 beat "Read" | foreground illustration | technical-plate/engraving style, monochrome graphite + one cool accent: a command packet approaching an inspection gate | **16:9** (user-reframed), centred subject, dark field matching `--bg` | user plate `a2-beat-read-gate-capsule.jpg` (repo `assets/`); caption `Illustration` |
| A3 beat "Predict" | foreground illustration | plate style: trajectory curve with dashed overshoot cone against limit ticks | same (16:9) | user plate `a3-beat-predict-trajectory-cone.jpg` (repo `assets/`) |
| A4 beat "Decide" | foreground illustration | plate style: a path meeting a curved guard surface, turned aside, motion arrows | same (16:9) | user plate `a4-beat-decide-arrow-deflection.jpg` (repo `assets/`) |
| A5 3D scene assets | interactive scene | Blender scene: controller module, gate frame, actuator head, packets; brushed-metal materials matching A1 | glTF/GLB, LOD-simple geometry, DRACO optional | authored in Blender by me (build step); licence ours |
| A6 scene poster | product/scene proof (fallback) | Blender offline render of the machine line (same scene, final frame composition) | matches stage aspect | rendered from A5; serves WebGL failure + loading |
| A7 og-image | share card | composite: darkened A1 + wordmark + one line | 1200×630 | generated + review |

**Imagery workflow (binding):** the user chooses every image. The chosen files live in the
GitHub repository https://github.com/dr4ken-soul/Parry under `assets/`; any agent implementing this project finds them
there and applies the roles and usage in the table below. This spec is the only usage
reference: no separate brief or manifest files exist, and none may be created. Record each
image's source in the repository where the files live. Supplied art is labelled as
illustration/atmosphere in the UI; it is never presented as product proof. Agents must not
regenerate, edit, or substitute the user's chosen images.

**Canonical filenames (use exactly these in the repo `assets/`):** `a1-hero-metal-macro.jpg`
(A1 hero background) · `a2-beat-read-gate-capsule.jpg` (Read beat) ·
`a3-beat-predict-trajectory-cone.jpg` (Predict beat) · `a4-beat-decide-arrow-deflection.jpg`
(Decide beat) · `parry-logo.png` (user-supplied brand mark — header, footer; 1254×1254
RGBA transparent PNG) · `parry-favicon.png` (user-supplied favicon — white guard glyph on a
dark chip, 1254×1254 RGB; downscale to 16/32/48px + apple-touch at build, no design change) ·
`a5-machine-line.glb` (build: 3D scene) · `a6-machine-line-poster.jpg` (build:
WebGL-failure/loading fallback) · `a7-social-card-1200x630.jpg` (build). All imagery is
`.jpg`; the logo and favicon are the exceptions — `.png`. Lowercase, hyphens, beat number
first; no dates or version words. All canonical images live directly in `assets/`; there is no separate candidates archive folder.

## 12. Acceptance criteria (visual and functional)

- [x] Hero shows the live stream (or labelled REPLAY) as the dominant proof; A1 atmosphere sits behind at 18% with a flat fallback.
- [x] The 3D machine line is a real Blender→glTF→R3F scene with scroll-scrubbed camera, DOM labels, text alternative, and poster fallback. No flat stand-in exists.
- [x] Footer is F1: giant PARRY with pointer-tracked sheen (resting state intentional), facts plate, honesty line, dynamic year. No toggle anywhere in the product.
- [x] Every motion in §7 runs unconditionally on every mount; grepping the codebase finds no `prefers-reduced-motion` branch and no motion switch.
- [x] Every number traces to telemetry or to a measured benchmark artifact (`bench/results.json` for the Linux baseline, `bench/results-qnx.json` and `bench/results-qnx-sched.json` for the QNX 8.0 target); pending figures read `Measurement pending first run`; REPLAY data carries its run date.
- [x] The hosted console offers a server target so any visitor can run live scenarios: REPLAY stays the default and labelled, the switch names the engine that is running, and the strip states it is not a QNX target.
- [x] The veto beat fires on `limit`/`veto` arrivals (debounced 2s under floods) and is interruptible.
- [x] Verified measurements never animate through intermediate values.
- [x] Keyboard-only console pass; focus returns correctly from drawer/sheet.
- [x] 360px: no horizontal overflow; evidence usable as a sheet; 3D usable or poster shown.
- [x] Contrast measured for all status pairs and the sheen; verdicts readable without colour.
- [x] Every image is the user-supplied repo file at its canonical name; none presents as product proof.
- [x] No fabricated logo, metric, screenshot, or device chrome anywhere.

## 13. Handoff notes

- **Open:** `bench/results.json` (first harness run); the
  Step 3D document if it exists outside the bundle.
- **Assumptions:** QEMU timing noise tolerable with sufficient samples; Blender exports clean
  glTF for the scene; Google Fonts availability (system fallbacks acceptable).
- **Risks:** 3D scope is the largest new item (mitigation: simple geometry, one camera spline,
  poster fallback); sheen contrast mid-transition (verify both extremes); SSE reconnect churn.
- **Order:** see `BUILD_GUIDE.md` §2.

## 14. Spec completeness check

- [x] Every route, section, and reachable state is represented.
- [x] Every primary action has trigger, outcome, feedback, recovery.
- [x] Data contracts and sources are truthful and labelled; unknown facts marked.
- [x] Copy follows the interface-copy rules; approved copy preserved.
- [x] Custom systems (veto beat, 3D scrub, sheen, stream, drawer) specify values, lifecycle, fallbacks.
- [x] Exact Tailwind recipes defined once and referenced; tokens centralised.
- [x] Motion map complete across all surfaces; always-on policy recorded as a user directive.
- [x] Breakpoints concrete; asset briefs complete with role/style/crop/source/fallback.
- [x] Sources distinguished ([U]/[D]/[P]/[A]/[R]); tools have named jobs.
- [x] Counts, schemas, routes, and acceptance criteria agree across spec and blueprint.
