# Motion Design Studio — reading notes

## Completion verification

- `/tmp/Motion-Design-Studio/FORMATS.md`: read completely, lines **1–462 of 462**; tool reported `truncated: false`.
- `/tmp/Motion-Design-Studio/MODES.md`: read completely, lines **1–355 of 355**; tool reported `truncated: false`.

## `FORMATS.md` — substantive notes

### Purpose and selection model

- A format defines the deliverable’s **audience context, hook window, runtime, platform safe zones, export specification, and failure modes**; it answers *what the piece is for*. `MODES.md` answers *how it is built and structured*.
- Select **one target format**, then pair it with the recommended **structural mode** and, optionally, a texture mode. Core rules in `SKILL.md` and `CRAFT.md` still apply.

### Format landscape

- **Startup/product/tech:** `hackathon-demo` proves a working build; `product-launch-film` creates desire and comprehension; `pre-launch-teaser` withholds the product to create curiosity; `feature-changelog` communicates one capability and one before/after shift; `sizzle-reel` creates momentum through rhythmic montage; `pitch-investor-video` argues market shift, product proof, traction, and vision; `saas-walkthrough` teaches a user to reach an outcome.
- **Creator/media/broadcast:** `video-channel-intro` supplies a brief identity sting after a cold open; `outro-end-screen` is designed around platform overlay geometry; `documentary-essay-graphics` supplies credible maps, documents, timelines, cutouts, and quotes; `broadcast-stream-package` is a reusable live-production module kit; `motion-case-study` exposes craft through synchronized deconstruction passes.
- **Commercial/spatial/interactive:** `3d-hardware-commercial` uses real volume, materials, light, and camera choreography; `event-stage-visuals` follows exact LED pixel maps, sightlines, codecs, and loop requirements; `interactive-ui-motion` defines interruptible live state machines and performant runtime assets; `social-ad-variations` is a muted-first, one-proof performance creative recomposed for each aspect ratio.

### Cross-format production lessons

- The opening must match the viewing context: working software immediately for a hackathon, consequence/problem before features for a launch, a designed first frame for social, and a cold open before a channel ident.
- Proof must remain legible and honest: use real data/component geometry, zoom into active UI, preserve chart baselines and labelled scales, and do not substitute warped or mocked UI for a functioning product.
- Platform delivery is part of composition, not an afterthought: exports, frame rates, alpha, aspect variants, safe zones, platform overlays, compression, and loop behavior alter layout and timing decisions.
- Pace needs contrast and hierarchy: launches focus on 2–3 outcome-led workflows, changelogs on one action/result, sizzles alternate density with stillness, walkthroughs sequence narration and action, and long-form work needs discrete resolved beats.
- Recurring traps are delayed substance, feature-list bloat, unreadably small UI, decorative motion without intent, auto-cropping across aspect ratios, and visual spectacle that undermines evidentiary or tonal trust.

## `MODES.md` — substantive notes

### Purpose and duration discipline

- Modes change craft parameters—visual language, movement vocabulary, pacing, and deliverable emphasis—not the underlying discipline in `SKILL.md`.
- Work longer than 90 seconds should use repeated **claim → evidence → verdict** cycles. A long demo must not be a short film merely stretched to a longer runtime.

### Mode distinctions

- **`brand-identity`:** make the mark arrive as the consequence of a designed transformation; restraint and the final lockup matter more than prolonged logo animation.
- **`cinematic-brand-film`:** establish a physical world with mass, inertia, depth of field, motivated cuts, and declared camera intent; show consequences before features.
- **`title-sequence`:** build an atmospheric world and withhold identity until the title is earned; avoid generic “epic” imagery.
- **`kinetic-typography`:** create a consistent typographic system with word-level timing and a small reusable movement vocabulary, not a different trick for every word.
- **`product-ui`:** animate actual state changes caused by real actions, using authentic geometry and frame-accurate trigger/response/settle choreography; usually lock the camera.
- **`explainer`:** teach one idea per shot through progressive disclosure and narration-synchronized diagrams; sequence type and diagram motion so they do not compete.
- **`data-infographic`:** motion encodes the comparison; preserve real baselines, paths, values, labels, and axes rather than sacrificing truth for beauty.
- **`abstract-generative`:** define a bounded, seeded rule set and seamless looping where needed; avoid unstructured particle noise.
- **`2d-motion`:** animate the drawing logic with honest flat geometry, constructed shadows, and layered parallax rather than semi-realistic shading.
- **`3d-motion`:** establish believable light, material, and physical camera behavior; never fake hardware with skewed screenshots or rely on an unchanging default HDRI look.
- **`product-ui-film`:** build trust through authentic interface behavior and real data, progressive disclosure, alternating light/dark grounds, and a logo held until last.
- **`evidence-demo`:** organize a long, detail-dense argument into self-contained claim/evidence/verdict beats with caption plates and explicit verdict marks.
- **`narrative-world`:** maintain a persistent environment, HUD, clock, or status layer in every frame so montage reads as continuous chronology.
- **`short-form-social`:** design the hook frame first, communicate one idea muted in under 15 seconds, and avoid delaying the payoff.
- **`hybrid`:** explicitly name the combination. Exactly one mode owns structure—arc, pacing, and cut rhythm—while the others contribute texture and vocabulary only.

### Selection and deliverables

- Before committing, state the job in one sentence, fix duration, address the mode’s trap, name the structural owner for a hybrid, match the deliverable emphasis to the request, and ensure the mode was not selected merely by default.
- Deliverables are mode-specific: word timing for kinetic type, interaction/state diagrams for UI, verified data specs for infographics, procedural bounds for generative work, lighting/material/camera specs for 3D, and a claim/evidence/verdict beat sheet for evidence demos.

## Applicable `hackathon-demo` + `evidence-demo` rules

### Ownership, objective, and runtime

- Use **`hackathon-demo`** as the target format, **`evidence-demo` as structural owner**, and **`product-ui-film`** for interface and data treatment. Do not let the supporting UI mode compete for control of the arc.
- The objective is to convince a technical judge in under three minutes that the problem is real, the code runs end-to-end, and the core insight is novel.
- `hackathon-demo` specifies **60–180 seconds**; `evidence-demo` is normally **90–210 seconds**. For this pairing, the hackathon format’s 60–180-second delivery window and timed arc govern.
- Export **16:9, 1920×1080, 30 or 60fps, H.264 `.mp4`**. It must survive muted skimming through persistent caption plates or crisp step labels, even when voiceover exists.

### Required timed arc: Claim → Live Proof → Verdict

1. **0–5s — Hook:** state the concrete failure/problem and show the working product immediately. No logo intro, team introduction, or “Hi, my name is…” preamble.
2. **5–25s — Setup & Stakes:** show the broken status quo/manual friction using one real number or artifact.
3. **25–120s — Core “Aha!” speed-run:** use real screen capture, live terminal output, actual API responses, or verified transaction hashes. Never use mocked slides pretending to be live software.
4. **120–155s — Architecture & Honest Scope:** show a crisp **2–3 node** system diagram and explicitly distinguish what works today from what is out of scope. Limitations are trust-building evidence, not weaknesses to hide.
5. **155–180s — Verdict & Lockup:** summarize the result, show the live URL/repository, and place the logo last.

### Evidence-demo beat construction

- Divide the core demonstration into self-contained, skippable beats. Every beat must contain **a claim, visible evidence, and a verdict**; a beat that never reaches a verdict should be cut.
- Give each beat its own ground or panel so it reads as a discrete unit. Preserve pacing discipline across the long-form argument rather than stretching a single continuous product shot.
- Primary deliverable: a **beat sheet** recording, for every beat, its claim, evidence artifact, verdict mark, caption-plate text, and duration.
- Use persistent **caption plates**: mono narration text in a dark chip anchored to a margin. They replace or reinforce voiceover, remain readable muted, and provide a continuous verbal spine.
- Use **stamp slams** for decisions (outlined, rotated verdict marks landing on the beat), **highlighter swipes** under exactly one key phrase, **evidence splits** with claim left/proof right, and **key–value tables** with mono authority-colored keys and human-readable values.
- Select a visual register appropriate to the argument: legal/exhibit (warm paper, high-contrast serif claims, mono machine voice, one red authority accent), technical dossier (cool paper, mono, grid rules, tabs), or editorial (paper, serif headlines, drop-cap numerals, marginalia). Favored movement is Reveal, Stamp, Sweep, Transform, and Punctuate.

### Capture, legibility, and product proof

- Prioritize real terminal, transaction, API, and interface evidence over rendered mockups. UI must use authentic component geometry and real field names, numbers, and units.
- Spotlight or zoom into the active UI region so terminal text and small interface details remain legible at 1080p.
- Keep a persistent step indicator or caption plate so judges scrubbing the timeline immediately know which stage they reached.
- For charts, draw axis first, line second, labels third; progressive disclosure should move from evidence to detail to conclusion. Reveal and hold the logo only after the argument is complete.
- Hard-cut between light/dark sections where useful to separate beats; avoid decorative gradients or transitions that obscure evidence.

### Required planning artifacts and failure checks

- Produce a **timecoded demo script**.
- Produce a **live-capture checklist** containing exact routes, real seed data, and an assertion that routes render real state.
- Include the **architecture-diagram beat** and the explicit current-scope/out-of-scope statement.
- Combine this with the evidence beat sheet and per-scene UI record: component, state, real data shown, and logo timing.
- Main trap to avoid: spending the opening on slides, team intros, or problem clichés while delaying working software. Also avoid unresolved evidence beats, fake UI, vague numbers, unreadable full-screen captures, and an incoherent hybrid with no structural owner.
