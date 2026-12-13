# Parry demo video — production summary

## 1. Deliverable status

- Final film: `out/parry-demo.mp4`
- Duration: **154.000 s**
- Resolution: **1920×1080**
- Frame rate: **30 fps**
- Video codec: **H.264**
- Audio codec: **AAC**, 48 kHz stereo
- Frame count: **4620**
- SHA-256 sidecar: `out/parry-demo.mp4.sha256`
- Automated QA records: `out/qa/qa-report.json`
- Human-reviewable chronological contact sheets: `out/qa/contact-sheet-01.jpg` … `-13.jpg`

The application was not changed. `git status` on branch `demo-video` shows only the
untracked `demo-video/` production tree; no Parry application source, build, package or
`.env` file was touched.

## 2. Creative direction

Parry is presented as a precision instrument on a robot’s command path, not as a generic
SaaS product. The film keeps one dark instrument register, one accent budget, and one
unambiguous focal point per frame. The persistent visual motif is the **interception line**:
a command path that is read before the actuator receives it.

Structural owner is `evidence-demo`; `product-ui-film` supplies the real-interface craft.
The film follows the requested rhythm: a fast hook, one hard design constraint, the device
contract, live host proof, QNX target proof, architecture and honest scope, then a closing
lockup. Every major beat has an explicit verdict.

## 3. Reference analysis

Full notes are in `research/refs-jdollar.md` and `research/refs-other.md`. They cover all
11 reference MP4s in the provided repository. The adapted principles are: caption-plate
spine, evidence split, stamp slams for verdicts, cursor as performer, numbers as heroes,
persistent step indicator, and a restraint line before the closing mark.

No reference branding, script, layout or whole creative execution was copied.

## 4. Motion-Design-Studio reading record

All 19 repository files were read completely. Reading notes are preserved in:

- `research/mds-1.md` — `SKILL.md`
- `research/mds-2.md` — `CRAFT.md`
- `research/mds-3.md` — `FORMATS.md`, `MODES.md`
- `research/mds-4.md` — `TECHNIQUES.md`, `PRODUCTION.md`, `ANALYSIS.md`,
  `BRAND_DIRECTION.md`, `SOUND.md`, `TOOLS.md`, `MCPS.md`
- `research/mds-5.md` — all nine `scripts/` files and `requirements.txt`

The film uses the skill’s evidence-demo workflow, typography floors, margin discipline,
motion vocabulary, and QC gate rather than every available technique.

## 5. Parry accuracy

The narration and captions distinguish **host simulator / server-live** from **QNX 8.0
QEMU target**. The film explicitly says and labels that the live console is not QNX.

Authoritative repository figures used in the film, from `bench/results-qnx.json`:

- target: `qnx-8.0-qemu-x86_64`
- samples: 10,000
- p50: 9.8 µs
- p99: 17.2 µs
- p99.9: 66.1 µs
- maximum: 1.53 ms
- scheduling: `priority-scheduling-not-aps`

The film also shows the exact `ClockCycles()` wording, the target log, and the CI-built QNX
binaries. It names the CI run for the target output rather than calling an untracked log
"committed". The host baseline and QNX scheduling-stress figures are named in the storyboard
so the target measurements are not read as an uncontextualised promise. The 100 µs figure is
described as a design budget, not a safety certification. Pass results are correctly described
without implying that every pass carries a reason code. No planned feature is presented as
shipped.

## 6. Scene plan

| Time | Scene | Purpose | Evidence |
|---|---|---|---|
| 00:00–00:08 | Hook | Establish the one-gate idea | illustrated command path |
| 00:08–00:22 | The risk | Explain why timing matters | design constraint + real console crop |
| 00:22–00:32 | The device | State pass/limit/veto contract | verified architecture diagram |
| 00:32–00:55.5 | Live veto | Show a real refusal with reason | server-live host simulator, explicitly not QNX |
| 00:55.5–01:22 | Limit · pass | Show clamping and byte-safe pass | server-live host simulator, explicitly not QNX |
| 01:22–01:47 | On target | Show QNX measurements and outlier | committed QNX target output and benchmark page |
| 01:47–02:14 | Scope | Explain architecture and honest limits | verified source + real 3D pipeline + scope table |
| 02:14–02:34 | Lockup | Close with value, URLs, music credit | end card, logo last |

Detailed scene-by-scene plan is in `STORYBOARD.md`; the operative timing JSON is
`src/timeline.json`.

## 7. Voice and narration

- Voice: Piper `en_GB-cori-high`, British English, one speaker.
- Licence: public-domain LibriVox dataset, recorded in `audio/VOICE-LICENSE.md`.
- Raw takes: `audio/vo/S1.wav` … `S8.wav`.
- Processed narration: `audio/processed/S1.wav` … `S8.wav`.
- Transcript verification: `audio/transcripts.json`.
- The restricted `en_GB-alan` voice was rejected and removed from the final deliverable set.

The first `devctl` wording produced an unclear spoken form, so the script was corrected to
“the device control call” and S7 was regenerated. All eight final takes fit their scenes.

## 8. Music and sound

- Selected track: **Deliberate Thought** by Kevin MacLeod, CC BY 4.0.
- One continuous 154 s excerpt from 23.456 s onward; the recording’s own ending is
  preserved. No loop.
- Attribution appears in the end card and is recorded in `audio/MUSIC.md`.
- Three alternates were measured and rejected; reasons are in the same record.
- The original score generator remains in `src/score.py` but is not used as the final bed.
- SFX: three original synthesized atoms only — tick, impact, type — used at the measured
  interception, veto, limit, pass and closing-mark moments. They are CC0.

Mixing uses narration sidechain ducking, a limiter, and loudness normalisation.

## 9. Motion and animation

- Easing is deliberate: ease-out for entry, ease-in for exit, ease-in-out for camera.
- No decorative glow, random movement, or unmotivated drift.
- The hero geometry is deterministic; every readable number is hard-coded from repository
  evidence.
- Scope rows are positioned explicitly to avoid overlapping.
- The terminal scene shows selected QNX target values verbatim and labels the selection.
- The end card builds the interception-line mark before the Parry emblem arrives.

## 10. Render pipeline

- `src/timeline.json` drives picture, furniture, narration placement and the music excerpt.
- `src/render-mg.mjs` renders deterministic motion-graphics frames through Playwright.
- `src/capture-app.mjs` records the real application and native guard, without changing app
  behaviour.
- `src/assemble.py` builds segments, overlays ASS furniture, mixes music/narration/SFX, and
  muxes the final MP4.
- `src/qa.py` runs the automated chronological review.

The final MP4 is intentionally picture- and audio-complete. There is no separate
audio-only render to hand-mix later.

## 11. Verification

Automated QA confirms:

- duration and frame count are exact
- 1920×1080, 30 fps, H.264 + AAC
- full decode to null succeeds
- no blank frames detected
- caption furniture was sampled at scene checkpoints; residual failures are OCR artifacts
  where direct cropped OCR confirmed the same text is visible
- product accuracy checks for QNX target, `ClockCycles()`, 10,000 samples, 9.8/17.2/66.1 µs,
  1.53 ms, `priority-scheduling-not-aps`, host-not-QNX separation, repository URL, site URL
  and music credit all pass
- integrated loudness: **−16.0 LUFS**
- true peak: **−1.0 dBFS**
- loudness range: **7.0 LU**

The full decode and per-second frame/luminance/edge review were performed by script; the
13 contact sheets are included so a human can inspect the film chronologically without
re-rendering.

## 12. Known limitations

- This sandbox has no working image-understanding or audio playback endpoint. Visual and
  musical review therefore used OCR, luminance/edge/contrast measurement, full decode,
  contact sheets, waveform/loudness checks and transcription rather than human sight or
  hearing.
- Tesseract occasionally misses or misreads small app UI, which produces false caption
  failures in the automated report. The affected captions were confirmed by cropped OCR and
  direct inspection of the underlying frames.
- The reference-video analysis is structural and measurement-based; it does not imply that
  any reference branding or execution was copied.
- The film remains unpushed and undeployed, as instructed.
