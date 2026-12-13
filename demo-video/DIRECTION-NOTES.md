# Motion-Design-Studio — operative directives for the Parry demo

Source: `/tmp/Motion-Design-Studio` (copied to `demo-video/refs/Motion-Design-Studio`).
Files read completely so far: SKILL.md, FORMATS.md, MODES.md, BRAND_DIRECTION.md,
TECHNIQUES.md, CRAFT.md. Remaining to read: SOUND.md, TOOLS.md, PRODUCTION.md, ANALYSIS.md,
MCPS.md, scripts/*.

## Format and mode
- Format: `hackathon-demo` — 60–180s, 1920×1080, 30 or 60fps, H.264 `.mp4`.
- Arc: 0–5s Hook (problem + working product immediately, no logo intro) → 5–25s Setup & Stakes
  (one real number) → 25–120s Speed-Run core flow (real capture, never mocked slides) →
  120–155s Architecture & Honest Scope (2–3 node diagram + what is out of scope) →
  155–180s Verdict & Lockup (summary, URLs, logo last).
- Structural owner: `evidence-demo`. Texture: `product-ui-film`. Optionally `data-infographic`
  for the measured-latency beat.
- Evidence-demo devices: caption plates (mono in a dark chip on a margin, persists across the
  shot, survives mute), stamp slams (rotated outlined mark lands on the beat to mark a
  decision), highlighter swipe, evidence split (claim left / proof right), key–value tables.
- Each beat must reach a verdict; a beat that does not is dead weight.
- Must survive muted skimming: caption plates or crisp step labels throughout.
- Persistent furniture: a step indicator / caption-plate channel in every frame (Rank 3–4).

## Hard rules
- Real screen capture beats re-rendering a UI. Use the real app, real data, real verdicts.
- Zero placeholder content: no pastel sample boxes, no lorem, no fake metrics.
- Determinism: anything the viewer reads or counts must be deterministic.
- One focal point per frame; three-tier hierarchy max (eyebrow → hero → meta).
- Hero type 60–80% of frame width; readable floors at 1080p: hero ≥84px, body ≥44px,
  diagram labels ≥40–48px, nothing under 22–24px.
- Margins: ≥80px horizontal, ≥100px vertical at 1080p; one margin system, unbroken.
- Camera: locked by default; move only to reveal information.
- Depth cues cheapest first: brightness → scale → blur → occlusion → parallax → perspective.
  Prefer near-orthographic for UI, diagrams, data.
- Texture stack at low opacity: grain (SVG fractalNoise, steps(5), 5–8%), 55% corner vignette,
  slight chromatic aberration, 105–110° sheen sweep.
- Accent budget: under ~10% of pixels, one accent per act.
- Ground changes are arguments — only switch when the argument changes.
- Pacing: never hold one energy longer than ~4s; alternate density and stillness.
- Timing: music is the clock. Pick BPM first. Lock the 3–5 hero actions to exact transients
  (±1 frame). Cuts on bar lines; readable holds breathe.
- Beat micro-motion: 1–2% scale/opacity pulse on every element, on the beat.
- Easing: easeOutExpo for hero reveals, easeOutCubic default, easeInOutCubic camera,
  mechanical/robotic may be linear (and only for machines).
- Durations @60fps: micro 6–12f, UI enter/exit 12–24f, small move 16–30f, hero 24–48f,
  camera 40–120f, colour-world change 8–20f, segment transition 24–60f.
- Stagger 2–6 frames per item; overlap actions; secondary motion after the primary stops.
- Copy rules (from SKILL.md + CRAFT.md): full stop ends a thought, comma carries one on;
  no em dashes in on-screen copy; fragments are allowed; vary sentence rhythm;
  no more than 10 words on screen at once.

## Anti-slop blacklist (explicit)
No multi-hue SaaS mesh gradients; no purple-blue dark glass cards; no decorative floating
shapes or particles crossing headlines; no identical fade-up entrances on every scene; no
bounce springs on everything (`back.out` only on the hero); no tilted flat screenshot
carousels; no pastel placeholder rectangles; no glow without a source; no unmotivated camera
drift; no linear easing on organic objects; no unmotivated key light.

## Parry-specific mapping (from verified repo state)
- Brand rulebook already exists in the app: dark instrument register, mono-forward type,
  near-black ground, accent colours, always-on motion. Extract the real tokens from
  `app/globals.css` rather than inventing a new identity (BRAND_DIRECTION gate satisfied by
  the existing system).
- Real assets available: `assets/a5-machine-line.glb` (Blender → glTF), `a6-machine-line-poster.jpg`,
  `parry-logo.png`, `parry-favicon.png`, A1–A4 imagery.
- Real evidence to show: QNX 8.0 target console (`artifacts/qnx-target-console.log`), devctl
  PASS line, `ClockCycles()` percentiles, the four scenarios, the live console veto, the
  benchmark page, the CI workflow.
- Motif for the end-card: the **interception line** — a command path that gets caught. The
  logo is built from that motif (logo-build technique), not faded in.
