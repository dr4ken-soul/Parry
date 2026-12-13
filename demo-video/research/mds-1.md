# Motion Design Studio — substantive notes and applicable rules

Source: `/tmp/Motion-Design-Studio/SKILL.md`
Reading status: complete, lines 1–719; exact source line count: 719.

## 1. Core directing philosophy

- Act as a motion design director, not merely an animation-prompt writer. Decide the message, viewing experience, hierarchy, and necessary movement, then specify those decisions precisely enough for execution by a person or tool.
- Remove motion until only necessary motion remains. Movement is justified only when it serves hierarchy, causality, physics, rhythm, or emotion; otherwise cut it.
- Prefer observable direction over vague adjectives. Replace “cinematic,” “premium,” “epic,” “futuristic,” or “dynamic” with concrete visible facts such as light direction and temperature, lens behavior, material, position, timing, and movement.
- Restraint is active design: one focal point, limited hierarchy, one hero effect per shot, deliberate negative space, and a willingness to delete one more element.

## 2. Choose the workflow before designing

- **Mode B — Creation:** use for an idea, product, brand, script, storyboard, brief, or attached Markdown project.
- **Mode A — Reconstruction:** use for an existing video that must be recreated, analyzed, or matched.
- Both modes share the same quality standards; they differ in how knowledge is obtained.

## 3. Mode A: reference reconstruction

### Deconstruct systems in a fixed order

Record these twelve observations before building:

1. **Length:** exact duration; structure changes substantially across 30, 60, and 150 seconds.
2. **Structure:** beat count, changes between beats, and repetitions.
3. **World:** one persistent place versus discrete scenes.
4. **Colour:** ground colors, number of color worlds, and accent amount.
5. **Hierarchy:** largest, second, third, and reading order.
6. **Type:** number of faces and each face’s permanent job.
7. **Motion:** moving elements, locked elements, and recurring signatures.
8. **Timing:** tempo, bar length, and events on downbeats.
9. **Camera:** locked or moving, and what each move reveals.
10. **Texture:** grain, vignette, aberration, halation, scanlines.
11. **Sound:** tempo, structure, and locations of strongest hits.
12. **Persistence:** elements present in every frame, such as ticker, HUD, world, or furniture.

### Measure rather than infer

- Derive geometry, timing, spatial claims, colors, cuts, and sound synchronization from the actual media, not visual guesswork.
- Useful measurements include per-frame average color for segment boundaries, spectral-flux audio onsets for structural hits, exact frame counts from duration and FPS, floor-rounded cut timestamps, shot-duration distributions, frame-delta activity profiles, consecutive-frame transition strips, ink bounding boxes, and iterative RS-Grid coordinate grounding.
- Profile loudness, dynamic range, quiet pockets, and frame-paired SFX.
- Assign one structural job per reference clip and separate **Measured Values**, **Visual Estimates**, and **Creative Proposals**.
- Verify X/Y interaction coordinates on rendered stills before coding paths, normalize waits by FPS, and read holds from `f_readable`.
- Available automation named by the source: `scripts/lib-analyze.mjs`, `scripts/timing-grid.mjs`, `scripts/analyze_sound.py`, and `scripts/scan_sfx_refs.py`.
- Verify every assumption before making it a dependency. Depth may be conveyed by size and brightness rather than strong perspective; an incorrect projection assumption can destroy the reconstruction.

### Reuse principles, not protected properties

- Generalize reusable principles: persistent furniture, cuts on bar lines, committed type scale, one color world per act, alternating grounds, diegetic time, and marks that indicate state changes.
- Do not reproduce source-specific properties such as another party’s wordmark, name, logo, exact brand colors, proprietary layout, mascot, or recognizable one-off character.
- Reconstruction means rebuilding timing, hierarchy, density, pacing, transition logic, and persistence, not cloning brand assets or distinctive inventions.
- If the user owns the brand/reference, state that and proceed with specifics. Otherwise tag moves by beat job and apply at least one Remix Operator: swap actor, swap scale, make literal, reverse, constrain, combine two families, move medium, or give it a cost.
- For a multi-beat reference-based piece, build a ripomatic first with `scripts/make_ripomatic.py` to test rhythm before final rendering.

### Report reconstruction status honestly

Classify each result as:

- **Measured:** identical because derived from the same measurement.
- **Reconstructed:** matching behavior with independently created curves/distribution.
- **Interpreted:** inferred from stills rather than observed in motion.
- **Divergent:** knowingly different, with the reason stated.

Never describe reconstructed timing as traced timing.

## 4. Mode B: creation pipeline

### Step 0: intake, classification, and tool setup

- Before designing, the skill directs the agent to load `FORMATS.md`, `MODES.md`, `BRAND_DIRECTION.md`, `TECHNIQUES.md`, `CRAFT.md`, `SOUND.md`, `TOOLS.md`, `MCPS.md`, and `PRODUCTION.md` dynamically.
- Classify the exact deliverable against `FORMATS.md`; examples include product launch film for a SaaS/AI announcement, feature changelog for a v2.0 UI release, SaaS walkthrough for a tutorial, and pre-launch teaser for prerelease hype.
- Extract all supplied information. If crucial inputs are missing, either ask one focused question set or state recommended defaults for confirmation. Important gaps include buyer pain/ICP, duration, aspect ratio, product URL/UI/Figma source, and output format.
- Synthesize principles across techniques using “One Reference Per Beat” and Remix Operators; do not copy timing cards verbatim or make slow, flat slide decks.
- Flagship craft targets named in the source: crisp `12–24f @ 60fps` interaction settles, `26–40%` 0.5-second visual activity in dynamic segments, hero sound lock within `±1 frame`, tight `-0.03em` display tracking, purposeful inline pills/bounds/depth-glow parallax, and tactile hardware/hand framing.
- Silently install and verify free local rendering/analysis tools when needed. For genuinely required authenticated or desktop-bridged MCPs, pause once, give connection instructions from `MCPS.md`, confirm connectivity, then resume.

### Step 1: ingest, empathize, and focus

Extract:

- **SUBJECT:** what the thing actually is.
- **ICP:** exact viewer persona, workflow, and primary worry.
- **CLAIM:** the single thing the viewer should leave knowing.
- **TENSION:** the viewer’s lived fear or gap before the product appears.

Rules:

- Begin with the viewer’s real problem so product features arrive as answers.
- Subtract accidental decoration until every font, background, anchor, and animation supports the claim or feature.
- Treat visible craft as perceived product quality; accurate UI, materials, light, and sound build trust.
- If input is only adjectives, ask once for subject and ICP, then proceed.
- Prefer sketches/blockouts for spatial proportions and voice notes for cadence/holds when available.

### Step 2: declare intent

Specify **PURPOSE**, **AUDIENCE** and existing beliefs, **FEELING** as one adjective plus a physical sensation, exact **DURATION**, **PLATFORM** with aspect/safe areas, and one-line **PROMISE**: “After watching, the viewer will ___.” Duration is the most consequential number because structure is not scale-invariant.

### Step 3: select format and structural mode

Choose on two axes:

- **Format (`FORMATS.md`):** one of the 16 deliverable types, which determines hook window, safe zones, exports, and audience expectations.
- **Structural mode (`MODES.md`):** brand identity, cinematic brand film, title sequence, kinetic typography, product UI, product UI film, evidence demo, narrative world, explainer, data infographic, abstract generative, 2D, 3D, or short-form social; hybrids are also supported.

When combining modes, name one **structural owner** for arc, pacing, and cut rhythm. Other modes contribute texture and vocabulary only.

### Step 4: dimension, toolchain, and asset integrity

Declare **DIMENSION** (2D/3D/hybrid), **TECHNIQUE**, **TOOLCHAIN**, and **CONTROL** (where frame accuracy is mandatory and where a model may improvise).

- **Determinism:** anything read, counted, or compared must be deterministic. AI is suitable for concept previs, style exploration, and organic atmosphere, not exact geometry, typography, numbers, or frame-exact timing.
- **Primary-tool integrity:** select the tool the shot genuinely requires and never silently downgrade because setup is difficult. Fix the environment or report the exact blocker.
- If no brand-series rulebook exists, propose three genuinely distinct visual directions before commitment; derive an immutable differentiation rulebook through ICP ideation and moodboard pattern extraction.
- No placeholders: no pastel sample boxes, Lorem Ipsum, or decorative filler. Build real UI/data up front. Temporary schematic massing must use the Monochrome Ink Ramp: `72% / 45% / 18% / 8%`, with active hero accent strictly `14%`.
- Gather real SVG logos, locally hosted official fonts, Figma tokens/exports, privacy-scrubbed real screen captures, accurate HTML/UI plates, and calibrated 3D assets. Do not let AI hallucinate brand or UI and do not depend on runtime network fonts.
- For multi-scene work, create a five-part frame-numbered `BRIEF.md`: `GOAL`, `DELIVERY`, `LAYOUT`, `TIMELINE`, `REVIEW`. Assign global frame indices, test the longest headline in the actual font, build Scene 1 first, and stop for still/cutoff verification.
- Scope revisions with four fields: `Where` (global versus scene-local), `Defect`, `What Changes`, `What Stays Fixed`.

### Step 4b: unified direction and independent critique

- Keep multi-scene orchestration in one director context and one coherent file/timeline. Splitting scene construction across parallel builders risks scale/color discontinuity, empty cut frames, and inconsistent pacing.
- Delegate a single fresh visual critic to inspect rendered contact sheets (`overview.png`, `holds.png`, `motion-N.png`, `beats.png`) without builder bias.

### Step 5: visual language

Palette contract:

- **GROUND:** one held neutral value.
- **ACCENT:** exactly one per act, normally under about 10% of pixels.
- **SUPPORT:** one mid-value for structure and hairlines.
- **WHY:** one sentence connecting palette to intent.

Prefer warm off-white and near-black to pure white/black in documentary, editorial, and product contexts.

Type-role lock:

- Maximum three faces, each with one permanent role.
- **Display:** heavy, tight tracking around `-0.02` to `-0.04em`.
- **Machine voice:** mono, uppercase, small, tracked `+0.18` to `+0.25em` for labels, metadata, telemetry, and UI chrome.
- **Accent:** serif italic for numerals, versions, or narrative fragments.
- Never switch a face’s role mid-piece.

Apply a uniform low-opacity texture stack: grain, vignette, slight chromatic aberration, and optional halation/scanlines.

### Step 6: composition

- One focal point per frame, non-negotiable.
- Maximum three hierarchy tiers: eyebrow → hero → meta.
- Design negative space and specify quiet regions.
- Use one unbroken margin system, generally 5–7% of frame width.
- Use an underlying grid and deliberately design persistence.
- Hero type normally occupies 60–80% of frame width; measure it rather than sizing timidly.
- Persistent furniture must carry information, not act as a sticker. It should retain identical geometry, remain low contrast, use machine-voice type, and avoid the accent color. It should tell the viewer what kind of place/system they are observing.
- Change ground only when the argument changes. Dark grounds can signify failure, autonomous action, or a bookend; do not switch merely for variety.

### Step 7: sequence structure

Give every beat one distinct job; adjacent beats must not share the same job. Select an arc appropriate to the task:

- Problem → Mechanism → Proof.
- Assertion → Evidence → Arrival.
- Claim → Evidence → Verdict, repeated for long demos.
- Cold open → Escalation → Peak → Resolve.
- Survey → Narrowing → Arrival.

Duration-specific structure:

- `15–30s`: one idea, hook → proof → logo, no repetition.
- `30–60s`: compressed four-act launch arc; Problem about `20–28%`, Use Case `43–55%`, Benefits `12–15%`, Outro `12–16%`. Empirical launch median: `30.6s`.
- `90–210s`: repeated self-contained, skippable claim → evidence → verdict cycles.

Do not stretch a 30-second structure into a 150-second demo. Reveal and hold the logo last in product/brand work.

### Step 8: movement language

Choose from reveal, transform, travel, deform, assemble, simulate, punctuate, drift, counter-motion, echo, stamp, and sweep according to communication purpose. Avoid default fade-and-slide.

- Use reveal for hierarchy, transform for continuity, travel for space/direction, deform for honest material behavior, assemble for systems, simulate for life/realism, punctuate for emphasis, drift for calm/tension/waiting, counter-motion for tension, echo for rhythm/depth, stamp for state changes, and sweep to direct attention.
- Choreograph grouped and staggered motion, secondary motion after the primary stops, overlapping action, and deliberately locked elements.
- Avoid dead holds: strong references have fewer near-still frames than weak ones. Add subtle secondary life such as micro-camera float, live UI typing/scroll, or slow 3D orbit while preserving legibility.
- Create directional motion blur by accumulating positions across the shutter interval, not by adding a generic blur filter. Enable only during actual movement so resting lockups remain crisp.
- CSS pitfall: `.layer.fill { position: relative; }` can override `.layer { position: absolute; }` at equal specificity and stack shutter copies in normal flow.

### Step 9: timing grid

- If music exists, choose BPM before other design. `beat = 60/BPM`; one bar is four beats.
- Place the 3–5 signature hero events exactly on downbeats or real transients, rhythmic cuts on bar lines, texture on offbeats/16ths, and optional 1–2% scale/opacity micro-pulses on the beat.
- Calm edits may breathe on readable holds of at least `0.8s` for text.
- Most cuts need not land on audio onsets; rigidly synchronize the few hero actions instead. Extend by whole bars with `retime()` rather than compressing text holds.
- Timing helper example: `node scripts/timing-grid.mjs --seconds 26.4 --fps 60 --bpm 150 --cuts 3.2,8.0,12.8`.
- For stories spanning time, advance an on-screen clock and lighting with the narrative.
- Do not sustain one energy level longer than about four seconds; alternate density and stillness.

### Step 10: transitions

- Treat transitions as meaningful state changes, not decorative effects. Move through worlds rather than wiping arbitrarily between shots.
- Candidate state changes: color world (strongest), scale, type state, density inversion, or depth.
- Avoid lazy seams through purposeful moves such as drop-and-rise camera travel, 90-degree edge-on spin with shutter blur, gradient light-band wipe, short directional blur dissolve, or in-place chip-to-button expansion.
- Reserve literal wipes, glitch, and smear for genuine stylistic commitments.

### Step 11: typography in motion

- Treat type as an object with mass, not a caption.
- Display tracking around `-0.03em`; mono around `+0.2em`.
- Display leading `0.85–0.95`; body leading looser.
- Stagger per letter; never uniformly scale all letters as the sole treatment.
- For scramble effects, test the longest word and ensure glyphs lock to the current word, not the first.
- Highlight exactly one word per headline.
- Standardize stat typography: huge number, mono unit, mono-caps label, repeated consistently across data moments.

### Step 12: camera

- Locked camera is the default. Move only when movement itself reveals information such as scale, allegiance, or entry into a space.
- State camera intent concretely; never request generic “dynamic camera movement.”
- In 2D/flat work, layered parallax often creates depth more effectively while keeping type stable.

### Step 13: light, material, and depth

- Every key light needs a visible or implied motivation: lamp, window direction, or screen glow.
- Depth cues, cheapest first: brightness → scale → blur → occlusion → parallax → perspective.
- Prefer near-orthographic projection for diagrams, UI, typography, systems, and data. Reserve perspective for genuinely volumetric subjects.
- Check for inverted projection that shrinks the near side and enlarges the far side.
- Glow must have a source and obey distance, falloff, and occlusion; decorative glow reads as synthetic.

### Step 14: sound and music

- Music is the primary clock. Match its arc to the visual arc rather than laying it over finished pictures.
- Sync hierarchy: downbeat for biggest event, beat for medium event, offbeat for texture.
- Every major transition needs designed sound; a riser or impact before each structural beat is mandatory under this system.
- Analyze the actual track with `scripts/analyze_sound.py` / `scripts/beat_grid.py`; hero transients require 0–1 frame tolerance.
- Place SFX in local scene time (`t(scene, frame)`) so retiming does not cause drift.
- Every SFX needs a visible cause. Trim initial silence so the true waveform peak lands on the action frame; keep music and SFX on independent stems.
- Use `whisper.cpp` for offline word timestamps/captions with 16 kHz mono PCM WAV, Silero VAD, and `-ml 1`.
- No AI-synthesized placeholder SFX in review outputs. Use layered lossless WAV/foley: transient + body + tail, shared room reverb, and 3–6 round-robin takes for repeats.
- Commercially usable source guidance in the skill: Sonniss `#GameAudioGDC`, Freesound filtered strictly to CC0, and Pixabay SFX; Kenney/Mixkit only for scratch timing.
- Target about `-15 LUFS`, 14–16 dB peak-to-loudness headroom, and 0.3–1.0 seconds of actual silence before the biggest reveal. Audition on headphones and a phone speaker.
- When music choice is open, produce a synthesized bed plus two or three sourced options. Trim, fade, level-match, and duck every candidate identically under measured narration so the comparison evaluates music rather than mixing.
- Licensing notes: FreePD closed in 2025; ccMixter’s API/catalogue is recommended; subscription libraries are not for submissions; Incompetech/Bensound/Pixabay require suitable credit or license review.
- Verify CC0 before download with two independent signals: the CC0 deed URL and a `cczero` system tag. Log every candidate, license, and rejection reason.
- Treat catalogue API failures as potentially silent and misleading. Retry transient failures, page listings, hydrate each record for license details, include required headers such as `Referer`, and sanity-check file sizes/durations. A plausible empty result is more dangerous than a crash.

### Real product capture

- Capture the real deployment for product films rather than relying solely on a re-rendered interface.
- Sign in genuinely and wait for content, not `networkidle`, which can fire while skeletons remain.
- Place claims over the real capture rather than beside it.
- Assert that each captured frame actually shows what its caption claims and fail the run if not.
- Never swallow lookup failures in a bare `catch`; report the underlying reason instead of producing plausible wrong frames.
- Assert which component a route mounts by rendering its returned tree, not merely reading source.
- Narration can be graphic: persistent mono caption chips anchored to a margin provide a readable muted verbal spine.

### Step 15: continuity checklist

- Color world consistent within acts and distinct between acts.
- Same typeface in the same role throughout.
- Unbroken margins and respected accent budget.
- Unchanged object geometry across cuts; animate transforms rather than redescribing shapes.
- Consistent light direction within scenes.
- Consistent motion vocabulary, with no late arbitrary technique.
- Required persistent elements present in every applicable frame.
- Consistent terminology in the direction document itself.

### Step 16: deliverable form

- Generation-model prompt: timecoded, observable language only.
- Concept/treatment: concept, palette, type roles, movement vocabulary, arc.
- Storyboard: per-scene frame, action, in/out timing, transition, audio cue.
- Shot list: shot, lens, movement plus intent, duration, sync point.
- Production brief: full human-team direction document.
- Keep creative principles separate from tool-specific implementation. Describe what the viewer sees and when.

## 5. Reusable systems library

1. Persistent furniture turns a sequence into a place.
2. A musical grid makes structural edits feel composed.
3. One color world per act creates transitions without arbitrary wipes.
4. Hero type at 60–80% width prevents timid scale.
5. Three-tier hierarchy prevents competing emphasis.
6. Type-role lock prevents an assembled look.
7. Live telemetry adds a genuine second rhythm channel; it must actually change.
8. Beat-synced 1–2% micro-motion adds aggregate life.
9. One accent per act, under about 10% of pixels, preserves emphasis.
10. Cheap depth cues and near-orthographic projection avoid unnecessary geometry.
11. Uniform low-opacity texture makes renders feel filmed.
12. State-change transitions preserve meaning.
13. Locked-by-default camera preserves significance.
14. Diegetic clocks and lighting turn montage into chronology.
15. Hard ground alternation creates stronger arguments than gradient drift.
16. Evidence splits place claim left and proof right for dense demos.
17. Stamps, badges, and highlighter sweeps mark state changes.
18. Verify before building; measure rather than infer.

## 6. Quality-control gate

### Tier 1: blocking requirements

Do not ship unless all pass:

- One unambiguous focal point per frame.
- Every movement has a valid purpose.
- Hero type is at least 60% of frame width or has an explicit justification.
- Typography is intact and readable.
- Geometry does not change between cuts.
- Palette, faces, margins, and lighting remain continuous.
- Cuts follow the grid and measured offsets are stated.
- No more than one hero effect per shot.
- Structure suits duration.
- Ending concludes; any logo arrives last and holds.

### Tier 2: quality markers

Check designed negative space, felt grid, organic easing, stagger/secondary motion, meaningful transitions, coherent depth/occlusion, motivated light/material, justified camera, originality rather than trend defaulting, and sufficient restraint to survive another deletion.

### Tier 3: common failure → root-cause fix

- Morphing geometry: lock shape and reuse references; animate transforms only.
- Flicker/boiling: shorten shots, lock camera, reduce elements/high-frequency texture.
- Broken type: composite type separately and minimize generated in-frame text.
- Random movement: define purpose, choreography, stagger, overlap, and follow-through.
- Effect overload: retain one hero effect and delete until the design nearly breaks.
- Unmotivated drift: lock camera and move only to reveal.
- Generic futuristic look: specify light, material, lens, and time of day.
- Decorative glow: add a source and correct falloff/occlusion.
- Clutter: enforce three tiers and one focal point.
- Mechanical motion: vary easing by element and add stagger/secondary motion.
- Cloning/floating artifacts: fewer subjects, explicit no-new-objects instruction, shorter generations.
- Over-smoothed lifelessness: add grain, texture, and slight timing irregularity.
- Disconnected scenes: add a persistent anchor or cut on a shared ground.

### Tier 4: inspection, approval, and learning loop

1. Run static checks and inspect full-resolution key stills before video. Look for color-management shifts, glare bleed, orphan words, small text, transitions, motion strips, and trails.
2. **Mandatory user stills approval:** before any final full-sequence MP4/ProRes render, show 3–5 full-resolution key stills directly to the user and stop unless preview was explicitly waived. Include opening hook, core product/UI action, mid-transition, and closing CTA/logo, or a Scene 1 contact sheet. Obtain approval for layout, type weight, contrast, UI accuracy, and visual feel; apply scoped revisions first.
3. After approval, compare expected and actual beats at matched full-resolution timestamps in `beats.png`.
4. Classify defects and fix root causes.
5. Reinspect changed regions and the full-film contact sheet; compare dynamic `26–40%` activity against flat `12–22%` stalls, run motion analysis, and check EBU R128 loudness.
6. Convert every owner/viewer revision into a durable rule in `lessons.md` so mistakes do not recur.

## 7. Supporting resources and when to use them

- `BRAND_DIRECTION.md`: audience empathy, subtraction, visible craft, moodboard-to-rulebook workflow, and three-direction divergence.
- `TOOLS.md`: engine selection/unlocking, primary-tool integrity, 3D hardware, Blender portability, maps, RS-Grid, verification, and shutter blur.
- `MCPS.md`: Figma, Adobe, Blender, Spline, Rive, Remotion/Remocn, and other live-app connector setup and platform traps.
- `FORMATS.md`: 16 deliverable playbooks, launch ratios, 600-frame launch specification, vertical safe zones, content rules, and exports.
- `MODES.md`: 15 structural/craft playbooks and traps.
- `TECHNIQUES.md`: empirical principles, remix operators, technique families, camera kinematics, masks, impacts, cursors, and beat-grouped recipes.
- `SOUND.md`: mix benchmarks, limiter/floor guidance, waveform trimming, dual-device checks, word sync, SFX latency, vocal carving, bass sync, and licenses.
- `PRODUCTION.md`: frame briefs, Scene 1 gate, UI sourcing, scoped revisions, determinism, Blender, OTIO handoff, stills QA, and lessons.
- `CRAFT.md`: anti-slop defaults, ink ramp, easing, readability floors, RTL/Arabic, tabular numerals, lighting/path tracing, persistence, and typography.
- `ANALYSIS.md`: reference corpus benchmarks, cut timing, activity, ink boxes, RS-Grid, and library findings.
- Scripts cover timing math, visual analysis, sound/beat/SFX analysis, ripomatic creation, gradient wipes, and Blender reveal/retiming helpers.
- A sibling `reference video/` library may be used for calibration, not copying.

## 8. Copy and punctuation rules for every screen and state

These rules apply to headings, body copy, labels, buttons, helper text, placeholders, tooltips, validation, empty/loading/error states, toasts, onboarding, and transition text.

- Decide whether a thought ends or continues before choosing a full stop or comma. Do not split one fact-plus-instruction into announcements or join independent clauses with a bare comma.
- Correct example: “Nothing was changed, so you can try again.” Avoid both “Nothing was changed. You can try again.” in that context and the comma splice “Nothing was changed, you can try again.”
- Labels, buttons, eyebrows, badges, and stats: no trailing punctuation.
- Field label aside: lowercase parenthetical with normal tracking.
- Helper sentence: one sentence and one full stop.
- Status confirmation: full stop, e.g. “Connected.”
- Related clauses forming one thought: comma or semicolon as meaning requires.
- Independent clauses: full stop, semicolon, or conjunction, never a bare comma.
- Long paragraphs: use full stops sparingly where meaning turns.
- No em dash in interface copy; use comma, semicolon, colon, or full stop. Em dashes are reserved for explanatory comments, not actionable UI prose.
- Sentence fragments are acceptable when the thought lands completely, e.g. “Not a launch.” or “Devnet only.”
- Vary sentence rhythm; repeated equal-length sentences read as generated.
- Treat on-screen text as the product’s voice, not a caption assembled from isolated fragments.
- Audit strings with every new screen/component/state, not in a later sweep. Audit shared strings once at their source.
