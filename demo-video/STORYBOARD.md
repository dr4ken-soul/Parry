# Parry — hackathon demo video: storyboard and production brief

**Deliverable:** `demo-video/out/parry-demo.mp4` — 1920×1080, 30fps, H.264 + AAC, target 2:32.
**Subject:** Parry only. **Format:** `hackathon-demo`. **Structural mode:** `evidence-demo`
with `product-ui-film` texture. **Framework:** Motion-Design-Studio
(`refs/Motion-Design-Studio`, all 20 files read completely — see `PRODUCTION-SUMMARY.md`).

**Honesty rules that bind every frame:** no QNX number may be attributed to the host; the
server target is labelled `SERVER LIVE, not a QNX target`; the 100 µs figure is called a
**design budget**, never a guarantee; QNX OS 8.0 has no adaptive partitioning, so the
scheduling story is `SCHED_SPORADIC` at priority 60, never "APS"; fixture data is labelled
`REPLAY` with its date.

---

## BRIEF

**GOAL** — In 2:32 a judge who has never seen Parry learns: it is a motion-safety guard that
sits on the device path, it answers pass / limit / veto with a reason, it does this on a real
QNX 8.0 target in microseconds, and it is honest about what it does not claim.

**DELIVERY** — Real console capture (native C simulator through the real bridge) as the proof
act; motion-graphics beats for the claim, the device path, the measurements and the close; one
British voice; one original score; caption plates on every shot so the film works muted.

**LAYOUT** — Parry's own design system, extracted from `app/globals.css`: ground `#0A0D10`,
surface `#0E1318`, ink `#EAF0F4`, soft `#A7B2BB`, muted `#74838D`, pass `#3DDC84`, limit
`#F2B33D`, veto `#FF5C5C`; mono-forward type (IBM Plex Mono / Instrument Sans, OFL). One
focal point per frame. 96px horizontal margins, 120px vertical. Accent spend under 10% of
pixels, and only on the verdict.

**TIMELINE** — Clock is the score: 96 BPM, 1.6 s per bar. All hero actions land on a bar line
or a half-bar. Scene cuts sit on bar lines; the five hero hits are locked to exact transients
(±1 frame).

**REVIEW** — Stills of every scene are rendered and reviewed before the full render. Final
gates: `ffprobe` (duration/resolution/fps/codec/audio), EBU R128, true-peak ≤ −1.0 dBTP, zero
black frames, no clipped text, no cross-scene label collisions, full-viewer pass.

---

# Scene plan

Nine fields per scene. `CAP` = caption plate (mono, dark chip, bottom-left, 64px from the
margin, persists across the shot). `STEP` = persistent step indicator, top-right.

## S1 — HOOK: the line that catches the command · 00:00.000 → 00:06.000 (6.0s)

1. **Purpose** — Earn attention in under two seconds and state the whole idea: a command path
   that gets caught. No logo, no slogan, no 10-second title card.
2. **Composition** — Near-black ground (`#0A0D10`), a faint 64px dot grid at 6% opacity. A
   single horizontal command path enters from the left as a 2px mono rule with a small square
   "command" packet travelling along it. At 62% width it meets a vertical **interception
   line**; the packet stops dead on it. Hero type sits right-of-centre, three lines, ragged
   right: "Every joint command / passes one gate / before the actuator." The emphasised phrase
   is `one gate`, in the ink colour, the rest in `#A7B2BB`.
3. **Animation** — Path draws left→right over 18 frames (easeOutExpo). Packet travels the
   path with a 6-frame lead-in, decelerating into the line over the last 12 frames
   (easeInOutCubic). On contact: a 4-frame 2px vertical flash on the line, the packet snaps to
   1px opacity in 2 frames, the interception line holds. Type enters in two staggered blocks
   (10-frame gap): block 1 rises 24px and fades in over 14 frames (easeOutExpo), block 2 over
   14 frames. Micro-motion: the whole grid breathes 1.5% scale on every downbeat.
4. **Typography** — Mono, 84px hero (right-of-centre block, 3 lines, max 10 words on screen at
   once), tracked +0.01em. Emphasis only on `one gate`. No wordmark yet.
5. **Camera** — Locked. No movement: the motion is in the path, not the camera.
6. **Voice-over** — "A robot controller sends three joint commands. Parry reads every one of
   them before the actuator does."
7. **Audio** — Score enters on a single low tick at 00:00.000; a filtered pluck answers at the
   interception (frame-locked +1). Music ducks 8 dB under the voice.
8. **Timing** — 6.0s. Packet hits the line at 00:02.900, on beat 2 of bar 2.
9. **Transition** — Ground darkens 4% over 12 frames; the interception line wipes up and out
   as the path rewrites itself into the device-path diagram (same geometry re-used).

## S2 — STAKES: what actually goes wrong · 00:06.000 → 00:20.000 (14.0s)

1. **Purpose** — Make the risk concrete with one real number, then hand over to the product.
2. **Composition** — Evidence split. Left third (36%): the claim, mono, 3 short lines.
   Right two-thirds: the real Parry console, cropped to the decision-feed column, dimmed to
   55% with the active row at full brightness. Between them a 1px rule.
3. **Animation** — Claim block enters with a 16-frame rise (easeOutExpo). Console crop scales
   from 1.04 → 1.00 over 24 frames while sliding 40px left (camera-like push-in). The active
   decision row's left edge draws a 3px pass-coloured bar top→bottom over 14 frames. A
   highlighter swipe (ink-soft, 22% opacity) wipes under `100 µs` across 18 frames.
4. **Typography** — Claim 54px mono, 3 lines, one emphasised phrase. `100 µs` set at 96px,
   mono, as the hero number, with a 26px caption beneath: "design budget, not a guarantee".
5. **Camera** — One slow push-in (4% over 5s, easeInOutCubic) on the console crop, clamped so
   no label leaves frame.
6. **Voice-over** — "A robot arm will happily execute a command that should never have been
   sent. One hundred microseconds is the budget Parry holds itself to."
7. **Audio** — Score thins to a pulse plus a low pad. One soft tick as the highlight lands.
8. **Timing** — 14.0s. Highlight swipe completes at 00:15.2, on a bar line.
9. **Transition** — The console crop dims and slides right; the three verdict chips rise into
   the next scene from the same horizontal band.

## S3 — WHAT IT IS: the device path · 00:20.000 → 00:38.000 (18.0s)

1. **Purpose** — Explain the architecture in one screen: controller → device → guard → plant,
   and the three answers.
2. **Composition** — Four nodes on a horizontal axis at 40% height: `CONTROLLER`,
   `/dev/parry`, `GUARD`, `ACTUATOR`. Nodes are mono chips with hairline borders. Under the
   guard node, three verdict chips stack: `PASS`, `LIMIT`, `VETO`, each in its semantic
   colour. Top-right: the step indicator. Bottom-left CAP: "One device. Three answers."
3. **Animation** — Nodes are drawn, not faded: each chip's border draws clockwise (14 frames,
   staggered 8 frames), then its label types on. The connector between nodes draws left→right
   in 10 frames; a small command packet runs the connector at 00:24.2 and 00:25.0. At the guard
   node the packet splits: three thin rays fan out to the verdict chips over 12 frames. `PASS`
   and `LIMIT` chips fill with a 1-frame tick; `VETO` fills with a 3-frame slam (scale 1.08 →
   1.00) and a rotated −4° outline stamp that lands on the beat. The command packet reaching
   `VETO` stops — the actuator node never receives it.
4. **Typography** — Node labels 34px mono, uppercase, tracked +0.08em. Verdict chips 40px
   mono, uppercase, each in its semantic colour and nowhere else. `VETO` is the only element
   allowed the accent colour in this scene.
5. **Camera** — Locked, orthographic. Depth comes from a 1px far grid, not perspective.
6. **Voice-over** — "Parry is a device class guard on the robot's own path. It answers pass,
   limit, or veto, and it always tells you why."
7. **Audio** — Score gains its arpeggio; each verdict chip gets one click, the `VETO` slam
   gets the low hit (+1 frame after the visual peak).
8. **Timing** — 18.0s. Node labels complete by 00:27.4; the veto fan-out lands at 00:32.0.
9. **Transition** — The diagram's connector line extends past the right edge and becomes the
   timeline rule of the next scene.

## S4 — LIVE PROOF I: a real veto · 00:38.000 → 01:05.000 (27.0s)

1. **Purpose** — Prove the product works. This is the centre of the film: the real console,
   a real scenario, a real veto.
2. **Composition** — The real `/console` page, full frame, 1920×1080. The camera is locked;
   the pointer is the performer. The decision feed occupies the right half; the scenario
   controls the left. A vignette keeps the eye on the feed. CAP bottom-left: "Live target.
   Native C guard."
3. **Animation** — The cursor travels (Playwright, eased path, 900ms) to `collision` → `Run`.
   The button's press state is visible. When the veto arrives, the feed row flashes the veto
   colour for 2 frames and the evidence drawer slides in from the right over 240ms
   (`--dur-drawer`, ease `--ease-out`). The reason chip `collision` and the risk value
   count up over 22 frames. A 3px veto bar draws down the left edge of the drawer.
4. **Typography** — UI type is the app's own. One overlay line, mono 44px, top-left:
   "Verdict: veto" in the veto colour, with `collision` as the reason beneath.
5. **Camera** — A 3% ui-focus-zoom toward the feed during the drawer open (easeInOutCubic,
   600ms), edge-clamped so the control column stays visible.
6. **Voice-over** — "Here is the real console, running the native guard over the bridge. I am
   asking for a collision. The command is refused, the reason is given, and the evidence is on
   screen."
7. **Audio** — Score drops 8 dB for the whole scenario run; a single soft tick marks the veto
   arrival (+1 frame); music re-enters at 01:00.
8. **Timing** — 27.0s. Cursor lands on `Run` at 00:42.0; veto at 00:47.5; drawer open
   00:47.7–00:48.0; evidence visible until 00:57.
9. **Transition** — No cut: the drawer stays open and the frame pushes in one more step,
   then a 16-frame dip to near-black bridges to S5.

## S5 — LIVE PROOF II: limit, then pass · 01:05.000 → 01:22.000 (17.0s)

1. **Purpose** — Show the full verdict vocabulary is real, not a special case.
2. **Composition** — Same console, same camera language. Two verdicts in sequence, each
   centred in the feed: `LIMIT` (joint limit, clamped command) then `PASS` (baseline safe).
3. **Animation** — Scenario chip click; the feed row fills with the limit colour; the applied
   command appears with the original value struck through and the clamped value beside it
   (both mono, the strike-through animated left→right in 8 frames). Then the baseline run:
   pass colour, a steady 1.2s hold with the row at rest.
4. **Typography** — Overlay mono 44px: "Limit: clamped to the joint range" then "Pass:
   command forwarded unchanged".
5. **Camera** — Locked; one 2% drift on the feed as each verdict lands.
6. **Voice-over** — "A joint that would exceed its range is clamped, not refused. A safe
   command is forwarded byte for byte."
7. **Audio** — Two ticks, one per verdict; the limit tick is brighter than the pass tick, so
   the mix still reads muted.
8. **Timing** — 17.0s. Limit lands 01:08.5; pass lands 01:15.0.
9. **Transition** — The console frame holds 8 frames, then cuts on a bar line to the target
   evidence.

## S6 — ON THE TARGET: measured on QNX 8.0 · 01:22.000 → 01:47.000 (25.0s)

1. **Purpose** — Move the proof from "works" to "measured, on the real target". This is the
   film's strongest evidence and must be labelled precisely.
2. **Composition** — Two beats. (a) A terminal frame, top-left origin, showing the real
   committed target console output `artifacts/qnx-target-console.log` — the device path, the
   `raw passthrough, safe pass, exact limit, veto, stats: PASS` line — with the file path and
   the CI run shown as mono metadata. (b) A data beat: the measured percentiles as bars from
   a true baseline, with the target label and clock under the bars.
3. **Animation** — (a) Terminal lines type on at 34 lines/s, and the `stats: PASS` line
   flashes the pass colour for 2 frames when it completes. (b) Bars grow from the true zero
   baseline with easeOutExpo over 20 frames, staggered 6 frames; the winning bar (p99.9)
   takes the ink colour, all others `--ink-muted`; the max outlier is marked with a 1px veto
   colour tick and the label `1.53 ms worst sample`.
4. **Typography** — Terminal 30px mono, real log text, unmodified. Data beat: percentile
   labels 32px mono; the two hero numbers (p50 9.8 µs, p99 17.2 µs) at 72px. Metadata line
   26px: `qnx-8.0-qemu-x86_64 · ClockCycles · 10,000 samples · 2026-12-12`.
5. **Camera** — Locked on the terminal; the data beat replaces it with a 12-frame vertical
   wipe that keeps the ground colour identical (one argument, one ground).
6. **Voice-over** — "These numbers were measured on QNX eight, in QEMU, with the QNX clock.
   Nine point eight microseconds at the median, seventeen point two at the ninety ninth
   percentile, exactly ten thousand samples. The worst single sample was one point five
   three milliseconds. We report that too."
7. **Audio** — Score thins to the pulse and a sub. A single low hit on the `stats: PASS`
   line; a higher click as each bar lands.
8. **Timing** — 25.0s. Terminal typing 01:23.0–01:31.0; data beat 01:32.0–01:41.0.
9. **Transition** — The bars collapse to a single horizontal line that becomes the rule of the
   architecture diagram.

## S7 — ARCHITECTURE AND HONEST SCOPE · 01:47.000 → 02:14.000 (27.0s)

1. **Purpose** — Show how it is built, then state plainly what it does not claim. This is
   the credibility beat and must not be rushed.
2. **Composition** — (a) Three-node system diagram: `CONTROLLER → /dev/parry (resmgr, iofunc,
   devctl) → PLANT`, with `ClockCycles()` timing and `slog2` logging noted on the guard node.
   (b) A restraint panel, set like a specification sheet, four rows: what Parry uses, what it
   is not, what is measured where, and where to check. The measured row also names the host
   Linux baseline (p50 0.2 µs, p99 0.3 µs, max 17.4 µs) and the QNX scheduling-stress run
   (p50 9.3 µs, p99 37.2 µs, p99.9 89.3 µs, max 1.50 ms), so the target numbers never look
   like an uncontextualised promise.
3. **Animation** — (a) Nodes draw on, connectors draw on, labels type on; the `resmgr` node
   gets a hairline bracket. (b) Rows reveal one at a time, 16 frames apart, each a 12-frame
   rise; the accent highlights only the phrase `not adaptive partitioning` — the one claim
   the film refuses to make.
4. **Typography** — Diagram 34px mono; panel keys 30px mono in `--ink-muted`, values 34px in
   ink. One emphasised phrase per panel.
5. **Camera** — Locked. The panel is a still frame with motion in the rows only.
6. **Voice-over** — "Under the hood it is a QNX resource manager: attach, write, and the
   device control call, with the guard scheduled sporadically at priority sixty. And to be
   clear about the limits: QNX OS eight does not provide adaptive partitioning, so this is a
   priority scheduling result, measured on the target. The hundred microsecond figure is a
   design budget, not a safety certification."
7. **Audio** — Score is at its lowest here — pulse and pad only — so the qualifications are
   completely intelligible.
8. **Timing** — 27.0s. Diagram 01:47.0–01:55.0; panel rows 01:55.0–02:06.0.
9. **Transition** — The panel's last row wipes down to a single rule; the score resolves to
   its final chord.

## S8 — VERDICT AND LOCKUP · 02:10.000 → 02:30.000 (20.0s)

1. **Purpose** — Reinforce the value, give the judge the two links, and close cleanly. The
   logo arrives last and holds.
2. **Composition** — Centred. Hero line: "Every command, checked before it moves."
   Below: the Parry mark, built from the film's own motif — the interception line crossing a
   command path — assembled from strokes. Then two mono links: `github.com/dr4ken-soul/Parry`
   and `parry-xi.vercel.app`. Then the restraint line: "Device class motion safety guard for
   QNX 8.0."
3. **Animation** — Hero line rises 18px over 14 frames. The mark is built stroke by stroke:
   the command path draws (12 frames), the interception line draws through it (8 frames), the
   two strokes cross and a 3-frame flash marks the catch. The links type on (10 lines/s).
   Everything holds still for the final 6s.
4. **Typography** — Hero 76px sans (Instrument Sans), links 36px mono in `--ink-soft`,
   restraint line 28px mono in `--ink-muted`. No wordmark animation tricks.
5. **Camera** — Locked, with a 1.5% push-in over the last 8s — the only camera move in the
   close, slow enough to read as a settle rather than a move.
6. **Voice-over** — "Parry. A motion safety guard that runs on the device path, answers in
   microseconds, and tells you why. The code and the target evidence are in the repository.
   Thank you."
7. **Audio** — Score resolves to the final cadence at 02:12.0, with one last low hit under
   the mark's build, and a 2.5s deliberate decay into silence. No hard cut.
8. **Timing** — 20.0s. Mark completes 02:18.0; links complete 02:22.0; the final 6s holds.
9. **Transition** — End of film. No further transition.

---

## Step indicator (persistent, top-right, mono 26px)

`01 HOOK` → `02 THE RISK` → `03 THE DEVICE` → `04 LIVE VETO` → `05 LIMIT · PASS` →
`06 ON TARGET` → `07 SCOPE` → `08 PARRY`. The active step is ink; the rest are `--ink-muted`.

## Caption plate script (bottom-left chip, mono 30px, max 8 words)

| Scene | Plate |
|---|---|
| S1 | "Every command passes one gate." |
| S2 | "100 µs is a design budget." |
| S3 | "One device. Three answers." |
| S4 | "Live target. Native C guard." |
| S5 | "Clamped, not refused." |
| S6 | "Measured on the QNX 8.0 target." |
| S7 | "What Parry does not claim." |
| S8 | "Device class motion safety guard." |

## Narration timing sheet

| # | Scene | VO start | VO end | Words |
|---|---|---|---|---|
| 1 | S1 | 00:00.6 | 00:05.6 | 18 |
| 2 | S2 | 00:06.4 | 00:16.9 | 27 |
| 3 | S3 | 00:20.4 | 00:32.9 | 24 |
| 4 | S4 | 00:38.6 | 00:54.5 | 33 |
| 5 | S5 | 01:05.4 | 01:16.4 | 21 |
| 6 | S6 | 01:22.6 | 01:43.2 | 49 |
| 7 | S7 | 01:44.4 | 02:08.4 | 58 |
| 8 | S8 | 02:10.4 | 02:27.6 | 35 |

Total ≈ 265 words at a 96 BPM, 2:32 runtime — a 105 wpm delivery, which leaves the music
room to breathe and keeps every sentence inside one shot.
