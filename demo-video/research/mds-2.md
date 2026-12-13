# Motion Design Studio: CRAFT.md notes

**Source:** `/tmp/Motion-Design-Studio/CRAFT.md`  
**Reading verification:** Complete reading of lines 1–642 inclusive. `wc -l` confirms an exact line count of **642 lines**.  
**Purpose:** Actionable art-direction, motion, typography, sound, continuity, and copy rules for production and delivery review.

## 1. Easing, timing, and choreography (lines 7–72)

### Choose easing from the action

- **Entering:** ease-out, decelerating into place.
- **Exiting:** ease-in, accelerating away.
- **Moving and settling:** ease-out-back for a small overshoot and settle.
- **Being pushed:** ease-in so energy gathers first.
- **Looping/ambient:** linear or sine, avoiding visible starts and stops.
- **Mechanical/robotic:** linear, stepped, or snappy easing only where machine-like behavior is intended.
- **Camera:** ease-in-out for slow, weighted, symmetric movement.
- **Snap/punctuation:** very fast ease-out over 6–10 frames.
- Linear easing is almost always wrong for organic subjects.

Useful named curves:

- `easeOutExpo`: very fast start and long settle; hero reveals.
- `easeOutCubic`: safe general default for UI and reveals.
- `easeInOutCubic`: cameras, state changes, symmetric moves.
- `easeOutQuint`: dramatic, expensive-feeling settle; use sparingly.
- `easeOutBack`: confident, slightly playful overshoot.
- `easeOutElastic`: spring for mascots, playful UI, and logo stings; easy to overuse.
- `easeInOutQuint`: heavy, cinematic motion for large objects and cameras.

**Spacing outranks curve selection.** A fast start with a long settle can feel heavy; a slow start and short finish can feel light. If motion feels wrong, adjust spacing before swapping easing curves.

### Duration budget at 60 fps

| Action | Frames |
|---|---:|
| Micro-interaction | 6–12 |
| UI enter/exit | 12–24 |
| Small object move | 16–30 |
| Large object/hero move | 24–48 |
| Camera move | 40–120 |
| Colour-world transition | 8–20 |
| Full segment transition | 24–60 |

Larger objects move more slowly. Nothing important should complete in fewer than 6 frames.

### Choreography rules

- Stagger grouped elements by **2–6 frames**; this is the cheapest way to create choreography.
- Overlap actions so the next begins before the previous ends.
- Add secondary motion or follow-through after the primary action stops.
- Use a **3–5 frame** counter-move for anticipation when intent should be visible.
- Beat micro-motion can make the whole composition feel synchronized:

```text
scale   = 1 + (beatDecay ^ 4) * 0.012
opacity = 1 + (beatDecay ^ 4) * 0.04
```

The scale formula peaks at 1.2%; use subtle per-element pulses rather than conspicuous bouncing.

## 2. Camera language (lines 76–109)

- Low angle looking up: power, dominance, scale.
- Eye level: neutral, honest, documentary.
- Slightly high: observational, mildly vulnerable.
- Top-down: analytical, diagrammatic, detached.

Lens choices:

- **14–24 mm:** expansive and aggressive, with strong distortion and speed lines.
- **35–50 mm:** natural and honest, closest to human perception.
- **85–135 mm:** compressed, premium, observational; flattens depth and isolates the subject.

For design-led work, prefer normal-to-long lenses because wide lenses distort type and geometry. Use straight moves for mechanical/institutional control, arcs for organic/human movement, push-ins for importance or tension, pull-backs for context or endings, trucks/tracks for lateral revelation, cranes for grand vertical transitions, and static cameras for deliberate confidence.

**Camera movement must reveal information, not merely add energy.** If removing the move costs no information, remove the move.

## 3. Lighting and materials (lines 113–168)

### Lighting setups

- Premium hero: one soft key 45° off-axis, dark fill, and a rim for separation.
- Product on neutral: large soft key, subtle ground gradient, one reflection.
- Technical/diagram: flat, even light without dramatic shadows; legibility first.
- Cinematic environment: motivated window/practical key plus haze or falloff for depth.
- Tactile surface: raking light and strong micro-shadows.
- Understated: ambient light with one subtle directional hint.

Every key needs a motivation such as a lamp, window, or screen. Unmotivated keys are a primary source of generic-looking lighting. Hard light is crisp and confrontational; soft light is diffuse and flattering; a hard key with soft fill is the most cinematic default. Contrast cool and warm sources rather than matching every temperature and flattening the scene.

For path-traced product work:

- Use PMREM studio HDRI lightformers and negative-fill flags; place lightformers for grazing chassis rims and use black cards to absorb ambient wash.
- Calibrate dielectric glass with `clearcoat: 1.0` and `clearcoatRoughness: 0.04–0.08` against brushed aluminium at `metalness: 0.85`, `roughness: 0.25–0.35`.
- Preserve specular edge highlights without washing out dark UI content.

### Material and depth rules

Material is its response to light, not merely its colour: matte has diffuse falloff; glossy has tight speculars; metallic has coloured environment-driven speculars and no diffuse; glass needs transmission, refraction, edge caustics, and Fresnel rims; fabric needs sheen and fold response; liquid continuously distorts speculars; paper needs matte translucency and fibre; stone needs micro-shadow in pits.

Depth cues in the reference's cost order:

1. Brightness: distant things dimmer; use first.
2. Scale: distant things smaller.
3. Blur: depth of field, at render cost.
4. Occlusion: overlap, free and unambiguous.
5. Parallax: differential layer movement.
6. Perspective: weakest and most expensive; last resort.

Prefer near-orthographic rendering for diagrams, UI, typography, systems, and data. Reserve perspective for genuinely volumetric subjects.

## 4. Sound and musical structure (lines 172–205)

Treat music as the clock; design to it rather than laying it underneath finished visuals.

- Downbeat of bar 1: largest visual event of the bar.
- Beats 2–4: medium events and secondary reveals.
- Off-beats: texture such as particles, grain pulses, and micro-motion.
- Sixteenth notes: shimmer, scatter, flicker, and micro-detail.
- Risers: build toward structural transitions.
- Drops/impacts: land on structural cuts.

Every structural transition needs designed sound: a **0.6–1.2 s riser**, an impact combining low body and high transient, a tail carrying into the next section, and one designed foley sound per major visual event.

Verify sync with onset detection on the actual audio, not an assumed beat grid. Report measured cut/transient offsets in frames. **0–1 frame is imperceptible; larger offsets should be fixed.** Carry four rhythm channels at different rates: cuts, beat micro-motion, slower irregular telemetry/caption changes, and continuous ambient loops.

## 5. Composition and typography (lines 209–333)

### Composition

Reading order is highest contrast, largest area, centre bias, rule-of-thirds landing points, then negative space. Use **exactly three hierarchy tiers, never four**:

1. **Eyebrow:** tiny mono, tracked out, low contrast; context.
2. **Hero:** large display weight and highest contrast; message.
3. **Meta:** small mono with hairline rules; proof.

Use one unbroken margin system, normally **5–7% of frame width**. Keep the grid felt rather than visible, and keep corner framing elements consistent across shots. Deliberately specify quiet negative-space regions; they give dense moments impact.

### Type settings and scale

| Role | Tracking | Leading |
|---|---:|---:|
| Display | −0.02 to −0.04 em | 0.85–0.95 |
| Machine | +0.18 to +0.25 em | 1.4–1.6 |
| Accent | −0.01 em | 1.1 |

Target frame-width shares: hero **60–80%**, sub **25–40%**, label **10–20%**, micro **6–12%**.

- Stagger letters; never scale all letters uniformly.
- For scramble/resolve, test the longest word and lock glyphs to the current word, not the original word.
- Echo/outline duplicates can provide inexpensive depth and rhythm.
- Apply optical kerning at final rendered size, not only metric kerning.

### 1080p readability floors

- Primary safe padding: **≥80 px horizontal**, **≥100 px vertical**; hero title outer ring **≥96 px**. Scale proportionally, so 4K is 2×.
- Hero headlines: **≥84 px**, typically 96–200 px.
- Supporting copy/subtitles: **≥44 px**; strict lower floor 32–36 px.
- Editor code in JetBrains Mono: **≥32–34 px**, line-height **1.62**.
- Whiteboard/diagram labels: **≥40–48 px** in world space, with 5–7 px ink strokes. On zoomed-out overviews, enlarge 1.5–1.7× or dim minor notes.
- Anything below **22–24 px** is a phone-readability trap; zoom instead of shrinking controls.
- After text settles, hold for **≥1.0 s + 0.25 s per word**. A short 1–2 word hit has a strict minimum of 0.8 s. Keep on-screen copy to ≤10 words and do not carry stagnant text into the next scene.
- Balance multi-line display heads of ≥40 px with `text-wrap: balance` or intentional breaks; no orphaned final word.

### Type integrity

- Never ask a generation model to render text that must be readable.
- Lock live numbers using `tabular-nums` in a fixed-width grid column or `data-count-fixed` container sized from the longest value and right-aligned. Use per-digit slots for serif old-style fonts without tabular numerals.
- Mark duplicate Bloom/Outline/Sheen text layers `aria-hidden="true"` or `data-check="ignore"` so linters do not report intentional overlays as collisions.
- For Arabic/RTL, explicitly set `dir="rtl"`, use a ZWJ-capable font such as Noto Sans Arabic, and never use naive `.split('')`. Preserve lam-alef ligatures, harakat, `U+200D`, and LTR numeral runs; animate by word/line or contextual glyph joiner. Avoid CSS letter-spacing and text-transform on cursive Arabic.
- Inspect letterforms at final size, test the longest word, and check descender/accent collisions. `clip-path` reveals need `-30% -10%` top/side clearance to avoid clipping tall glyphs into slivers.

### Continuity audit before delivery

- **Palette:** one held ground per act; accent below roughly 10% of pixels; no late colours outside the palette contract.
- **Typography:** same face per role, consistent tracking, stable hierarchy ratios.
- **Layout:** unbroken margins/grid; identical corner elements.
- **Objects:** unchanged geometry, consistent frame-relative scale, no unexplained additions.
- **Light:** consistent key direction, temperature, and shadow logic within a scene.
- **Motion:** stable vocabulary, stagger and secondary motion throughout, camera locked unless justified.
- **Sound:** cuts on the musical grid, measured offset stated, designed sound on every structural transition.

## 6. Motion blur (lines 337–359)

Reproduce shutter blur by accumulating the moving element at multiple positions across the exposure interval, not by applying an isotropic blur filter.

```text
shutter = 1/2 frame (180° film default)
samples = 5–9 along the travel path
weight  = remaining exposure per sample; front samples dominate
apply   = only while actually moving
```

Never blur a settled lockup. Smear must follow travel direction. Avoid the CSS stacking trap where `.fill { position: relative }` overrides `.layer { position: absolute }` at equal specificity, causing blur copies to flow as ghosts; give copies a dedicated class or inline `position: absolute`.

## 7. Persistence, ground, and narrative argument (lines 363–462)

Persistence must be load-bearing. Test it by asking whether removal costs the viewer context, time, place, or proof of continuity. If removal costs only decoration, it is a sticker.

Four ranks, weakest to strongest:

1. **Texture:** particles, scattered squares, faint grids; only for genuinely dead frames.
2. **Identity:** fixed logo/wordmark/brand colour; confirms continuity of the piece.
3. **Furniture:** nav, status chip, section label, frame, timecode; locates the viewer in an interface.
4. **Ontology:** HUD, environment, caption channel, clock, or live ticker that defines what kind of thing is being observed; turns shots into a coherent place or system.

Use a HUD only for systems/process/data, a world only when location matters, a clock only for measurable narrative time, a ticker only when real-time change is part of the argument, captions for runtime over 60 seconds or absent voiceover, and nav/chrome only for a real interface demonstration.

Persistent-layer specification: fixed position; mono uppercase tracked machine voice; subordinate but readable contrast; near-neutral rather than accent colour; optional 1–2% breathing pulse but no travel; identical geometry every frame. It must not become a competing subject.

### Ground semantics

A ground switch must signal a change in the argument: failure, analysis versus product, human explanation versus autonomous action, or deliberate dark bookends. If nothing changed, do not switch. In long, visually static pieces, intentional 3–6 beat alternation can maintain rhythm, but it remains a designed semantic/rhythmic choice rather than atmosphere.

For one different member of a group, use an **inverted card** rather than an explanatory label. For diegetic time, advance the story clock rather than playback time, track lighting to that clock, and scale correctly: a 60-second piece depicting a day advances 24 hours. A coherent clock makes montage read as chronology.

## 8. Captions, marks, and data typography (lines 466–505)

Caption plates render narration as graphic type and survive muting. Use mono or small sans sentence case in a dark, generously padded, modest-radius chip, anchored consistently to a margin, usually bottom-left. Hold for the whole shot being narrated. Give every long-form piece one to provide a verbal spine across long runtimes.

Use one kind of mark consistently:

- **Stamp:** outlined rectangle, rotated 4–12°, lands on the beat, one accent colour; marks a decision.
- **Highlighter sweep:** left-to-right bar matching text height; directs attention to one phrase.
- **Badge:** small high-contrast filled mono-caps pill; communicates `PASS`, `LIVE`, `NEW`, etc.
- **Highlight word:** exactly one accent-coloured word per headline, never two.

Give all statistics one repeated family structure: huge tight-tracked display number; small mono baseline-aligned unit; low-contrast uppercase tracked mono label; signed accent-coloured delta; and one mono context line such as `per 24h`.

## 9. Ground, register, and anti-generic controls (lines 509–573)

Prefer warm off-white and near-black to pure white/black in documentary, editorial, and product registers; warm values read as surfaces rather than screens. Alternate grounds, not subtly similar shades. Choose register intentionally:

- **Instrument/HUD:** systems, platforms, data products.
- **Editorial/exhibit:** legal, compliance, analysis, research.
- **Cinematic:** consumer, brand, lifestyle.
- **Playful/tactile:** consumer apps, pets, education, onboarding.

### Explicitly banned defaults

Put these exclusions in the brief, inspect the first test render, and add newly observed clichés:

- Multi-hue rainbow SaaS mesh gradients behind thin white text.
- Unmotivated purple-blue dark glass cards.
- Decorative floating shapes or particles crossing headlines.
- Identical `fade-up` entrances in every scene.
- Bounce springs everywhere; `back.out` belongs strictly on the hero.
- Tilted flat screenshot carousels.
- Pastel placeholder “sample content” rectangles.

### Measured contrast floors at 1080p

- Normal body/caption text below 24 px: **≥4.5:1** against its actual backing.
- Large display/headline text at ≥24 px, or bold at ≥18.66 px: **≥3.0:1**.
- Stroked/drop-shadowed display type over photography/video: **≥1.6:1** direct-ground contrast plus a protective scrim/shadow.

For neutral structure and temporary blocking, use the monochrome ink ramp: **72% primary ink, 45% muted/meta, 18% borders/rules, 8% surface fill, 14% single active hero accent tint**.

### Diagnostic rules

If work looks generic, replace unobservable adjectives with light/material/lens/timing decisions; motivate light; remove decorative glow that ignores falloff/occlusion; add grain/vignette/aberration; commit hero type to 60–80% width; apply the movement-purpose rule; and add slight timing/texture imperfection.

If motion feels mechanical, replace organic linear easing with ease-out, stagger 2–6 frames, add follow-through, vary duration by object size, and add beat micro-pulses.

If type looks weak, enlarge by frame-width targets, tighten display tracking toward −0.03 em, increase weight to 800–900, restore three-tier hierarchy, and make hero type the highest-contrast element.

If the sequence falls apart in motion, cut rather than morph distinct objects, enforce one focal point, make transitions state changes, preserve frame-relative scale, and keep one hero effect while deleting effect stacking.

## 10. Copy and punctuation rules (lines 577–642)

These rules cover every user-facing string in every component and state, including transitional text, errors, loading, empty states, tooltips, placeholders, and onboarding.

- Decide from meaning whether a full stop ends a thought or punctuation/conjunction carries one onward. Do not repair comma splices mechanically.
- Use `Nothing was changed, so you can try again.`, not two disconnected announcements and not `Nothing was changed, you can try again.`
- Labels, buttons, eyebrows, badges, and stats take no trailing punctuation.
- Field-label asides are lowercase parentheticals with normal tracking.
- Helper text is one sentence with one full stop.
- Status confirmations take a full stop, for example `Connected.`
- Join related clauses with an appropriate comma/semicolon/conjunction; never join independent clauses with a bare comma.
- Use full stops sparingly in long paragraphs, breaking where meaning turns.
- Use no em dash in interface copy; choose comma, semicolon, colon, or full stop.
- Fragments such as `Not a launch.` and `Devnet only.` are valid when the thought is complete and lands more strongly.
- Vary sentence rhythm; three equal-length sentences can sound generated.
- Treat on-screen text as the product's voice, not as a caption assembled from isolated fragments.
- Audit strings with each new ship, not in a later sweep. Audit shared strings once at their source.

## Delivery rule set

Before calling a piece complete, verify: readable type at final rendered size and after camera zoom; intentional camera/light/material choices; staggered, overlapped, physically motivated movement; real-audio sync with measured frame offsets; one coherent visual hierarchy and persistent structure; semantic ground changes; stable continuity across every shot; crisp settled frames with directional blur only in motion; explicit anti-generic exclusions and measured contrast; and a full copy/punctuation audit across all states.
