# Reference video analysis — remaining five (Kick_Off, MystiqueMide, Roninxx ×2, ___l______ support)

Source dir: `/tmp/hackathon-demo` (read-only; no source file or `/root/Parry` file was modified).
Working artifacts were produced under `/tmp/refs-other-analysis/` (per-video: `probe.json`, `frames_1fps/`, full audio WAVs, `scene_metadata.txt`, `transition_events.json`, `ebur128.log`, `frame_audio_stats.json`, `ocr_1fps.txt`, `transcript_*.json/.txt`, contact sheets). Frames/audio/sheets were deleted after analysis (see Cleanup at bottom).

Pipeline per video: ffprobe → complete 1 fps JPEG sequence (q2, full res) → ffmpeg scene-select (score > 0.06) with clustered peaks → dense ±0.6 s extraction at 0.2 s steps around every peak → full audio extraction (48 kHz stereo + 16 kHz mono) → EBU R128 + silencedetect + per-frame diff/brightness/saturation stats + per-scene dominant-color quantization + 8-window FFT band analysis → tesseract OCR of **every** 1 fps frame → faster-whisper transcription (local, CPU). Vision-model captioning was attempted and is covered under Limitations.

Provenance: all files are X (Twitter) encodes (`handler_name: Twitter-vork muxer`, isom/mp4).

---

## 1. Kick_Off — "Our demo video for Kick0ff is here. Built for XLayerOfficial TapeOut Accelerate"

**Technical**
| | |
|---|---|
| Duration | 153.62 s (video 153.60 / audio 153.62) |
| Resolution / fps | 1920×1080, 30 fps (h264 High, yuv420p, 561 kb/s video) |
| Audio | AAC LC stereo, **96 kHz** (unusual, Twitter re-encode), 128 kb/s |
| Created | 2026-11-30 |
| Loudness | −16.1 LUFS integrated, LRA 2.5 LU, true peak −1.5 dBFS (loud, compressed, VO + bed) |

**Verification counts**: 154/154 one-second frames extracted (matches ceil(153.6)); tesseract OCR on all 154 (153 non-empty); 23 scene-change events (all peaks clustered, 161 dense frames at ±0.6 s/0.2 s steps); 33 speech segments transcribed (faster-whisper base, en, p=1.00); EBU R128 + per-frame stats complete.

**Opening (0–7.9 s)**: black card, white centered text revealed line by line in sync with VO: "X Layer and TapeOut asked builders / for projects / that meet the real needs / of Web2 and Web3 users." Small top-right nav strip "X Layer TapeOut Accelerate". No logo mark, no music sting — straight into copy.

**Progression**
- 7.9 s → light iOS-style app UI (bg `#f5f5f7`): **Kickoff** header, "Solo prediction — Say the score before kickoff. Prove it after.", example player card "Ada's prediction 2-1", "Premier League — Arsenal v Chelsea", "Sealed 18:20. Kickoff 18:30. The time is stamped by X Layer, not by us."
- 12.9 s (hard cut, scene score 1.00) → 13–26.7 s **dark group-chat story** (bg `#000`): iMessage-style thread "Match day group chat", Bayo: "Arsenal to win 2-1. Calling it now." then after the match "I said 2—1 before the match!" — bubbles pop in sequentially.
- 27.2 s (cut 1.00) → app: "Start a group", "Have a code already? Join with a code.", "Group name", "You started this group. 1 player."
- 32–56 s: league browse ("Friday, 27 November"; league tiles Premier League / Champions League / NBA / WNBA; "Football - No matches right now"), match screen "Nottingham v Chelsea", prediction sheet ("How does it end?" Home/Draw/Away, "Goal Goal" Yes/No, "Result 1 point"), countdown "Predictions close at 20:50, in 1 hour 18 minutes".
- 56–68 s: "mya's record — 0 Points" → after scoring "2 Points"; TapeOut "TapeSend" badge; mention of "TapeOut Circuits 9, 10, 11" (68 s).
- 68–88 s: "This week" leaderboard with league filter chips; result rows updating.
- 95–112 s: "Start a group" → "Weekend Cup", "Your name", Host flow (brand-sponsored groups).
- 113–119.7 s → **dark economics slide**: "1,000 players", "$30 a month" (to run on X Layer) vs "$120 a month — the proposed price".
- 120.4 s (cut 1.00) → "Kickoff on X Layer": "The league's account 0x24ad6f...6b6982 [Copy]", "TapeOut processor".
- 131–141 s: "Save a card of your last match", "Every prediction" TapeSend card.
- 145–146 s: website URL overlay "5-2-409.tapekit.org".
- 147.2 s (cut 1.00) → black end card: "Kickoff — Our entry for X Layer TapeOut Accelerate" (holds to 153.6 s).

**Typography**: iOS-system look — SF-style geometric sans, sentence case, medium/semibold weights, dark gray on `#f5f5f7`; title cards white-on-black with generous letter spacing. No decorative display faces anywhere (per OCR text shapes + tile rendering).

**Palette/motion**: black (`#000`) ↔ `#f5f5f7` two-world design; saturation ≤ 5 throughout. Motion is UI-state driven: bubbles popping, counters (0→2 Points), list row updates, screen-to-screen cuts. No easing-heavy motion design; the 60 fps-style smoothness of the set is absent (30 fps capture).

**Camera**: none — pure screen capture + typographic cards; zero camera footage or people.

**Transitions**: hard cuts only; the five strongest (12.9, 27.2, 112.6, 120.4, 147.2 — all score 1.00) are single-frame switches (dense frames at ±0.6 s show no crossfades). Within-screen changes (0.1–0.3 scores) are state updates, not wipes.

**Interface proof (strongest of the set)**: 153/154 seconds carry readable UI text; concrete proof artifacts include an on-chain address `0x24ad6f...6b6982`, timestamps ("Predictions close at 20:50"), per-league leaderboards, and a live URL `5-2-409.tapekit.org`.

**Music**: continuous instrumental bed under everything (FFT low band 30–250 Hz stays 38–43 dB across all 8 windows; no silence gaps ≥ 0.8 s detected). No track identification performed (no music-ID available).

**Voice-over**: single male narrator, warm, conversational; reads the intro card, then narrates the app; numbers spoken match on-screen values. Whisper: 33 segments, continuous from 0.2 s to 151.7 s (essentially wall-to-wall VO; ~24 s of gaps).

**Pacing**: 0.15 scene events/s; three acts (setup story 0–27 s / product demo 27–112 s / economics + proof + CTA 112–153.6 s); nothing dwells longer than 14 s except app sections carried by VO.

**Conclusion**: flagship-quality screencast demo for the X Layer TapeOut hackathon. Real-product UI, real timestamped proof points, honest cost slide, on-chain receipt screen. The strongest "interface proof" reference of the five; weakest on motion-design flourish.

---

## 2. MystiqueMide — "Introducing Ebbryn: cash that comes back on time"

**Technical**
| | |
|---|---|
| Duration | 164.05 s |
| Resolution / fps | 1920×1080, 30 fps (h264, 832 kb/s) |
| Audio | AAC LC stereo 48 kHz, 128 kb/s |
| Created | 2026-09-27 |
| Loudness | −16.4 LUFS, LRA 6.3 LU, peak −1.4 dBFS (widest dynamics of the loud three) |

**Verification counts**: 164/164 1 fps frames; OCR 164 frames, 161 non-empty; 34 scene events, 238 dense frames; 27 speech segments (faster-whisper base, en p=1.00); full audio/EBU/stat suite complete.

**Opening (0–7 s)**: white page, small wordmark "ebbryn" with a chevron glyph, black pill badge "USDC CASH OFFICER", headline "Cash that comes back on time" appearing progressively; top nav "How it works / Vaults / Docs" fades in ~4 s; hero CTAs "Withdraw anytime / Plan my cash / See a real plan"; vault chip "IXHYB - Avalanche (whitelist)".

**Progression**
- 8–14 s: "IDLE CASH — Money waiting for payday earns nothing. USDC sitting idle doesn't earn yield on its own. Put in your own numbers." → animated counter: "500000 USDC waits 14 days a month" → "11,506.85 USDC a year is what that cash isn't earning."
- 14.5–17 s: "PAYROLL RUNWAY — 128,400.00"; "AGENT OPERATORS / AGENT FLEET — Keep every agent funded. Put the rest to work." with "Ready 81,600.00 / Parked 46,800.00".
- 16.7 s (cut 0.32) → **dark feature block** (bg `#18181a`, 17–26 s): "WHY CODE CHECKS THE MODEL — We asked a model to plan payroll cash. It counted payroll twice. A real SERV answer from our testing, run through the same eight checks every Ebbryn plan goes through. It never reached a wallet." + "WHAT SERV SAID" panel.
- 25.6–26 s → back to light: "Locked. Nothing can be signed until a plan passes." / "HOW IT WORKS — Three steps. You stay in control of every one." (1 Setup / 2 Plan / 3 Moves) / "What the checks guarantee, on every plan: Every payout is funded exactly once…"
- 33.6 s (cut 1.00) → "BUILT ON — Two layers doing real work. SERV REASONING / RWA VAULTS" (OpenServ logo).
- 36–55 s: **app walkthrough, Step 1**: "€ Back to home", "STEP 1 OF 3", Balance 128,400.00; "Agent fleet" tab; payouts table "Name / Amount (USDC) / First date / Repeats"; "Contractor payroll 42,000 USDC" typed in live.
- 55.8–60.6 s: Setup ✓ → "2 Plan" → "PLANNING" (spinner state at 59 s).
- 60.6–89 s: **Plan screen**: "YOUR PLAN — 81,600.00 ready. 46,800.00 parked. NEXT 30 DAYS" timeline; "WHERE IT GOES — Keep 81,600 USDC liquid to cover the 42,000 USDC October 1 payroll, all 36,000 USDC of agent payouts, and 3,600 USDC for three extra days of agent spend."; schedule "OCT 1 Contractor payroll", "OCT 14 - WITHDRAW FROM VAULT 42,000.00"; "Park 46,800 USDC in the deposit-accepting sync vault"; SCHEDULED badge; vault chip "IXHYB - BSC 46,800.00".
- 89.7–112 s: **failure demo**: "Recorded SERV output, Sep 24. Shown to explain the checks. Moves are always locked for it." → "PLAN REJECTED — This plan didn't pass." (Ready 8,450.00 / Parked 11,550.00; "SEP 28 - WITHDRAW FROM VAULT 8,000.00"; "Keep $450 liquid for three days of agent spend at $150 per day, plus $8,000 for the Oct 1 payroll.")
- 109.6/112.5 s cuts → 113–139 s **Step 3**: "Mainnet preview: park 46,800.00 USDC. Connect the wallet that holds the USDC. Nothing is signed until you approve each step." → "Connect wallet >" → connected state "Wallet 0x9f75...015c / Disconnect / USDC 0.00 of 46,800.00 needed / Gas". (123 s: one stray dark frame with a screen-share notification "@ Olumide - Perso / Working on it. / Desktop" — recording artifact.)
- 140–157 s: **docs tour**: "The eight checks", "Rules and hard limits — the most you'll park, as a percentage of your balance, and extra days of daily spend kept ready. If a rule and a hard limit disagree, the hard limit wins.", "Ebbryn only accepts transactions aimed at the vault and USDC contracts it expects, and checks that the approval is exactly the deposit amount."
- 158 s (cut 1.00) → end card: "ebbryn — TRY IT — ebbryn.midelabs.xyz — github.com/mystiquemide/ebbryn — OpenServ SERV Reasoning + IXS" (holds to 164 s).

**Typography**: modern sans (Inter/Geist-class), sentence case, tabular numerals in the financial UI; the dark feature block uses the same face at high weight. Badge/pill labels in caps ("USDC CASH OFFICER", "PAYROLL RUNWAY").

**Palette/motion**: white `#fefefe` product world + one charcoal feature block; saturation ≤ 6 (near-monochrome, faint mint tint `#edfef9` on CTAs). Motion = marketing-site scroll (dozens of 1–3 s micro-segments = smooth scrolls), animated money counters, live form typing, stepper transitions. 34 events — most cut-dense video of the set.

**Camera**: none. Screencast + page-scroll motion.

**Transitions**: cuts between marketing sections and app states; strongest at 33.6 s (1.00) and 158 s (1.00); the dark↔light flips at 16.7/25.6/26 s are score 0.24–0.32 (real theme changes, single-frame). Dense frames show no blends.

**Interface proof (excellent)**: full 3-step app flow with real numbers, a rejection path with dated audit note ("Recorded SERV output, Sep 24"), a wallet address `0x9f75...015c`, gas row, mainnet-preview copy, docs pages, live domain `ebbryn.midelabs.xyz` and repo `github.com/mystiquemide/ebbryn`.

**Music**: low-key ambient/electronic bed throughout (low band 33–43 dB all windows; one softer outro window 33/25/11 dB at ~141 s matching the closing crawl). No silence gaps.

**Voice-over**: single male narrator, calm explainer; narrates setup ("I enter my balance, my payouts, and my cash rules in plain English"), the eight-checks pitch, and signs off "Serve plans, code checks, IXS builds, you sign. Ebbryn, cash that comes back on time." 27 segments, ~146 s of speech of 164 s.

**Pacing**: 0.21 events/s; hero → problem → trust-story → how-it-works → live app (setup/plan/reject/sign) → docs → CTA. Longest holds: 42–54 s table section (13 s) and 113–122 s signing step (10 s).

**Conclusion**: the most complete narrative of the five (product + failure story + docs + repo). Marketing site and app share one visual system; proof density is high. One recording artifact (notification popup at 123 s) is the only blemish.

---

## 3. Roninxx — "How to make a demo video with Opus 5.5" (Exhibit A chargeback agent)

**Technical**
| | |
|---|---|
| Duration | 146.20 s |
| Resolution / fps | 1920×1080, 30 fps (h264, 865 kb/s) |
| Audio | AAC LC stereo 48 kHz, 128 kb/s |
| Created | 2026-09-27 |
| Loudness | −16.6 LUFS, LRA 4.1 LU, peak −4.4 dBFS (most headroom; no limiter slam) |

**Verification counts**: 146/146 1 fps frames; OCR 146/146 non-empty; 15 scene events, 105 dense frames; 37 speech segments (faster-whisper base, en p=1.00); full stat suite complete.

**Opening (0–7.9 s)**: warm cream board (bg `#f4f0e7`); a phone-notification stack builds top-down: "TUE 09/02 3:41 PM — UPS: Delivered. Left at front door." → "THU 09/04 8:12 AM — 'Got it Tuesday, thanks!'" → "THU 09/18" (chargeback date). No logo first — story first.

**Progression**
- 8–24.5 s: "THE RESPONSE WINDOW — Days to answer. Or lose the sale and pay the fee." explainer board; "The merchant has days to answer with…"; "AI tools can draft it in seconds" beat.
- 24.7 s (cut 0.09) → 25–34 s **brand reveal**: "EXHIBIT A — It can only argue from evidence — A chargeback agent built on SERV Reasoning" (dark stamp-like tile flashes at the cut).
- 34–92 s: **live product demo** on a cream website: header "EXHIBIT A / © SERV Reasoning / live / How it works / Chargeback defense that can't make things up." Per narration and OCR headers: Dana's dispute exhibits (order, tracking, email, support ticket) → "Hit build" → prompt-injection found inside the ticket ("someone planted instructions for an AI inside that ticket, telling it to concede") → "Exhibit A treats evidence as data… quarantined before any model sees it" → "SERV maps every exhibit to Visa's rules, with a Kronos audited prompt, prompt guard, and a strict schema" → per-fact quotes → code checks → "The verdict is code, not the model" → "Fight!" → rebuttal drafted from verified facts only; shadow agent checks every sentence cites an exhibit; "Hover any citation to see the exact quote behind it"; final pass deletes unevidenced sentences; export "straight into Stripe's dispute evidence fields"; "Every SERV call lands in the audit trail. This whole case cost under a cent."
  - OCR only captures headers here (body text too small at 1 fps tiles), but scene events at 88.6 (0.16), 92.8 (0.48), 95.7 (0.33), 101.2 (0.55) mark real screen-state changes inside the demo (verdict → draft → audit views).
- 100 s: one dark flash tile (cut 0.55 area) — momentary dark UI state/overlay.
- 120–135 s: "WHAT SERV DOES / WHAT CODE GUARANTEES" split board: "Kronos — procedural card-network rules", "serv_prompt_guard — adversarial evidence".
- 135–142 s: pricing board: "Exhibit A charges fifteen percent of what it recovers. Only when it wins. Free when it tells you not to fight."
- 142–146 s: end card: "EXHIBIT A — Chargeback defense that can't make things up. — exhibit-a-pi.vercel.app".

**Typography**: editorial serif-flavored display on cream (the "EXHIBIT A" lockup reads like a legal stamp), body in a humanist sans; sentence case, warm brown-gray ink (`#6b6a62` tiles). Distinct brand identity vs the Apple-gray and white products of the other videos.

**Palette/motion**: cream paper `#f4f0e7` + ink; saturation ~11–18 (warm); two dark moments (93 s, 100 s). Motion: notification stack build, board-to-board cuts, and a 36 s continuous app segment (53–88 s) whose small frame diffs = cursor moves/typing, i.e. genuine live interaction.

**Camera**: none; flat art + screencast. Virtual "camera" limited to straight-on static boards.

**Transitions**: cuts; only 15 events (lowest density of the four 30 fps videos) — long continuous demo sections instead of montage. Strongest: 92.8 (0.48), 101.2 (0.55), 95.7 (0.33).

**Interface proof (strong)**: full working web app at `exhibit-a-pi.vercel.app`, evidence-quarantine behavior, per-citation hover quotes, Stripe export, audit trail, pricing page. Body-level OCR is not readable (small text at 1080p + cream bg) — headers and the transcript carry the proof.

**Music**: steady lo-fi bed (low band 39–45 dB throughout; final window drops to 36/22/5 dB = outro fade). No gaps.

**Voice-over**: single male narrator, fast, confident; the densest script of the five (37 segments, wall-to-wall from 0.05 s to 142.9 s, ~7 s total gap). Includes the literal "Fight!" beat.

**Pacing**: 0.10 events/s — slowest cut rate of the set; carried by narration over a 60 s live demo. Three-act: story (0–25 s) → brand + product (25–120 s) → architecture + pricing + CTA (120–146 s).

**Conclusion**: the best "show a real working agent + safety story" reference: a genuine prompt-injection scenario handled on screen, evidence-quoting as the differentiator, and a live URL. Typography/brand identity is the most distinctive of the five.

---

## 4. Roninxx — "I'm creating a motion video skill for Opus 5.5" (Blast Radius motion piece)

**Technical**
| | |
|---|---|
| Duration | 64.04 s |
| Resolution / fps | 1920×1080, **60 fps** (h264, 2504 kb/s — highest bitrate of the set) |
| Audio | AAC LC stereo 48 kHz, 128 kb/s |
| Created | 2026-10-18 |
| Loudness | −16.5 LUFS, LRA 2.9 LU, peak −1.5 dBFS |

**Verification counts**: 64/64 1 fps frames; OCR 64 frames, 55 non-empty (9 fully-blurred motion frames — expected in a motion piece); 5 scene events, 35 dense frames; transcribed twice — **faster-whisper small** (16 segments, word timestamps) and base (consistent); full stat suite complete.

**Opening (0–4 s)**: dark montage of real security news screenshots, panned/zoomed with virtual camera: GitHub advisory "axios npm supply chain compromise #10636", "Snyk Blog — Miasma supply chain attack: malicious code found in @redhat-cloud-services npm packages", npm registry search frames, "cache poisoning vector" article. Documentary cold open, no brand.

**Progression**
- 4.0 s (cut 0.97) → full-bleed dark motion graphics (bg `#0d1015`): kinetic typography, one phrase at a time: "It always starts with one package." (6–8 s, word-by-word reveal) → "One install. One update." (11–12 s) → particle/node burst (13–15 s) → "The question was never if," → "It's how far it goes." (16–20 s).
- 21.4 s (cut 0.07) → 22–28 s **product concept board**: "Blast Radius — One dependency. Every connection." animated dependency graph; nodes light up sequentially to "5 of 10 services affected" (26–28 s).
- 30–38 s: "And when the next one hits… you won't hear about it from the news." over press-masthead shapes (Security/News, Inf(ormation)SECURITY, The Register).
- 38.3–46 s: "Blast Radius watches every new advisory." → "And the moment one touches your stack, it tells you what happened." (dark typographic continues; frames at 43–46 s blurred = fast motion).
- 46.4 s (cut 0.14) → 47–51 s **light product mockup** (cream): notification card "BLAST RADIUS / NEW ADVISORY — axios reaches 5 of your 10 services. 01 What happened. A axios vulnerability…" + "repositories, bypassing code review."
- 52.4 s (cut 0.96) → 53–55.8 s: "while everyone else is caught off guard…" → "you're already fixing it."
- 57–63 s **end card**: logo reveal "Blast Radius — Know how far it goes, before it does." (fade out 63–64 s).

**Typography**: motion-graphics type system — large condensed/heavy sans, sentence case, tight leading, word-level animation timing synced to VO; advisory mockup uses the same family in UI-card form. This is the only video of the five designed as kinetic typography first.

**Palette/motion**: near-black `#0d1015` base with **highly saturated accent color** (mean saturation ~95/255 inside scenes vs ≤ 6 for the app videos); one light product interlude. Motion: virtual camera pushes/pans over screenshots, particle graph animation, word-timed type, light flashes on cuts. 60 fps source makes pans visibly smoother (highest bitrate, 2.5 Mb/s).

**Camera**: virtual only — push-ins and lateral pans over flat screenshots; no real camera footage.

**Transitions**: 5 events total (long scene holds); the three big ones (4.0 s 0.97, 33.6 s 1.00, 52.4 s 0.96) are hard cuts; blurred frames at 43–46/51–53 s indicate fast whip-style moves rather than crossfades.

**Interface proof (weak by design)**: fictional product — one advisory-card mockup ("5 of 10 services", "01 What happened") and a logo lockup; no live app, no URL, no chain addresses. It demonstrates motion craft, not a working product.

**Music**: punchy electronic bed, strongest bass of the set (low band 42–48 dB in every window), no gaps, ends with the mix. Fits the thriller tone.

**Voice-over**: male, dramatic trailer delivery ("This year, the code we trust started turning on us."), 16 segments over 59 s of the 64 s. Small-model transcript has minor word errors mid-mix ("Won't hear about it from the blast radius watches…" overlap), base transcript agrees on content.

**Pacing**: 0.08 events/s but constant intra-scene motion; 8 narrative beats in 64 s (~8 s/beat). Feels the fastest of the five despite the fewest cuts.

**Conclusion**: the motion-design showcase — this is the artifact the tweet is advertising (a "motion video skill"). Best-in-set motion quality, sound design, and typography; least product proof.

---

## 5. ___l______ — "support teams solve the same problem over and over again" (Meros)

**Technical**
| | |
|---|---|
| Duration | 135.08 s |
| Resolution / fps | **1280×720, 25 fps** (h264, 373 kb/s — lowest fidelity of the set) |
| Audio | AAC LC stereo 44.1 kHz, 128 kb/s |
| Created | 2026-10-09 |
| Loudness | **−22.7 LUFS** (6+ dB quieter than the other four), LRA 8.7 LU, peak −3.8 dBFS |

**Verification counts**: 135/135 1 fps frames; OCR 135/135 non-empty; 12 scene events, 84 dense frames; 38 speech segments (faster-whisper base, en p=1.00); full stat suite complete.

**Opening (0–13.5 s)**: dark-green ambient canvas (hue-locked: dominant `#204b2a` → `#08150e`); typographic setup, one line at a time: "Support starts from zero." (1–4.5 s) → "The fix vanishes with the ticket." (5–8.5 s) → a support window glows in over code-like glyphs (`i++`, terminal-ish fragments at 9–13 s). The whole video stays inside one dark-green brand world.

**Progression**
- 14.0 s (cut 0.32) → **product site** (14–26 s): header "MEROS — How it works / For organizations / For customers / Organization owner? Sign in".
- 26–44 s: **support workspace**: "New conversation / Sign out", "Evidence", "Mark resolved", "sessions", "Previous conversations"; a persistent watermark "Recorded product test" confirms a staged-but-real session.
- 44–62 s: **org console**: "Northstar Labs / Northstar Support", "Pending review (0)", "No Fix Cards waiting for review — Resolved issues with a grounded, reusable fix will appear here for…", "Reviewed (2)".
- 62–77 s: "Shared fixes (1)" appears with entry "[sharen_fix]" — the memory artifact being demoed.
- 78–99.5 s: **customer conversation (Alice)**: CSV import fails; the assistant answer is on screen at 100–110 s: "…delimited columns, is typically caused by the file using semicolons rather than standard commas. However, an HTTP 422 (Unprocessable Entity) error means that the server understands the content type of the request…"
- 110–119 s: proposed fix checklist: "1. Column Headers: Ensure your CSV column headers match the exact field names required by the system (check for typos, capitalization, or missing columns). 2. Data Formats: Verify that dates, phone numbers, email addresses, or numerical values are in the correct format."
- 120.0 s (cut 0.28) → **end card** (lighter green `#214e2c`): "MEROS — Solve it once. Remember it for everyone. — usemeros.vercel.app — Share the fix. Keep the customer private." (holds to 133 s; fade at 134 s).

Brand note: OCR/URL give **"Meros"** (use**meros**.vercel.app); the ASR heard "Maros" — same brand.

**Typography**: quiet geometric sans, sentence case, small sizes; the 720p/25 fps encode limits stroke legibility at 1 fps tiles but OCR still captured 135/135 seconds of text.

**Palette/motion**: single dark-green world end-to-end (saturation 142–155, hue constant) — strongest color identity of the five; end card lightens one step. Motion is minimal: window glows, text reveals, UI state changes; max frame diff 31.7 (calmest video of the set).

**Camera**: none. One ambiguous blurred first second (possibly a real-world backdrop) — flagged uncertain.

**Transitions**: 12 events; the three meaningful ones (14.0 s 0.32, 17.2 s, 120.0 s 0.28) separate site → workspace → end card; the 96 s middle (14–109 s) is one continuous product world with small diffs.

**Interface proof (good, low-fidelity)**: real workspace with conversation actions (Evidence, Mark resolved), an org console with review states (Pending review (0) → Shared fixes (1)), a specific support case (HTTP 422 / semicolon CSV) and its published fix card, plus the honest "Recorded product test" watermark and live URL `usemeros.vercel.app`. The Walrus shared-memory claim in the VO is not visibly proven on screen (no storage view shown) — noted as an unproven claim.

**Music**: soft ambient bed; quietest mix (overall RMS −26.2 dB vs −17.5/−19 dB elsewhere); dips at ~90 s and ~120 s (hi band −9/−6 dB) mark section changes.

**Voice-over**: single male narrator, measured, story-driven ("Alice's CSV import fails with HTTP 422… Later, Bob runs into HTTP 422…"), ends "Meros, solve it once. Remember it for everyone." 38 segments; speech spans 0.5–131.4 s.

**Pacing**: 0.09 events/s; two-act: problem + product (0–120 s) + end card. The 96 s app middle is the longest continuous section across all five videos.

**Conclusion**: the "calm enterprise" reference — one color world, slow burn, concrete before/after (Pending review 0 → Shared fixes 1). Technically the weakest encode (720p/25 fps, −22.7 LUFS) but narratively the clearest problem→mechanism→outcome arc.

---

## Cross-video observations

- **Shared genre conventions**: problem vignette (0–30 s) → brand reveal → live product → pricing/economics → URL end card. Every video ends on a domain/entry card.
- **Loudness discipline**: four of five mastered to −16.1…−16.6 LUFS (streaming standard); Meros is an outlier at −22.7 LUFS.
- **Palette identities**: black↔iOS-gray (Kickoff), white+charcoal (Ebbryn), cream paper (Exhibit A), black+neon accent (Blast Radius), dark green (Meros). No two share a palette.
- **No real camera footage in any of the five**; all motion is screen capture, kinetic type, or virtual moves over flat art.
- **Cut densities**: Ebbryn 0.21/s > Kickoff 0.15/s > Exhibit A 0.10/s ≈ Meros 0.09/s > Blast Radius 0.08/s (but Blast Radius has the most intra-scene motion).
- **Proof artifacts on screen**: chain addresses (Kickoff 0x24ad6f…6b6982; Ebbryn 0x9f75...015c), live URLs (5-2-409.tapekit.org, ebbryn.midelabs.xyz + GitHub repo, exhibit-a-pi.vercel.app, usemeros.vercel.app), dated audit notes (Ebbryn "Sep 24"), watermarks ("Recorded product test").

## Verification summary (hard counts)

| Video | dur (s) | 1 fps frames | OCR non-empty | scene events | dense frames | ASR segments (model) | LUFS / LRA |
|---|---|---|---|---|---|---|---|
| Kick_Off | 153.62 | 154/154 | 153/154 | 23 | 161 | 33 (base) | −16.1 / 2.5 |
| Ebbryn | 164.05 | 164/164 | 161/164 | 34 | 238 | 27 (base) | −16.4 / 6.3 |
| Exhibit A (how-to) | 146.20 | 146/146 | 146/146 | 15 | 105 | 37 (base) | −16.6 / 4.1 |
| Blast Radius (motion) | 64.04 | 64/64 | 55/64 | 5 | 35 | 16 (small) + base cross-check | −16.5 / 2.9 |
| Meros (support) | 135.08 | 135/135 | 135/135 | 12 | 84 | 38 (base) | −22.7 / 8.7 |
| **Total** | **662.99** | **663** | **650** | **89** | **623** | **151** | — |

Additional artifacts: 36 labeled 1 fps contact sheets + 24 dense-transition sheets were generated during analysis; per-frame mean-RGB/diff series, per-scene dominant-color palettes, silence lists, and 8-window FFT band tables saved per video (`frame_audio_stats.json`, `scene_palettes.json` at `/tmp/scene_palettes.json`, `transcript_*.json` with word-level timestamps for the small model).

## Limitations

1. **No vision-model frame captioning.** The hosted vision endpoint rejected every image (provider 400 INVALID_ARGUMENT, including fetched public URLs), and local VLMs (SmolVLM-256M/500M, both cached) ran at ≈1 token/s on this sandbox's ~1-effective-core CPU — a single frame exceeded 5 minutes, so systematic VLM description was abandoned. Visual style claims (typeface class, palette, motion character) therefore rest on objective measurements: per-frame color quantization, brightness/saturation series, scene-score clustering, frame-diff chains, and OCR — not on model "looking". Exact typeface identification (e.g., SF Pro vs Inter) is inferred, not confirmed.
2. **Small-text OCR gaps**: full body text inside the Exhibit A app demo (34–119 s) and small UI rows elsewhere was below reliable OCR size; those sections are evidenced by headers, scene changes, and narration instead.
3. **ASR model split**: Blast Radius was transcribed with faster-whisper **small** (word timestamps); the other four with **base** (compute constraint: small runs at ~0.2× realtime on this box). Base-quality transcription is good but a few proper nouns are approximations ("serve"→SERV, "chronos"→Kronos, "Maros"→Meros, "Report back"→"Chargeback"); word-level timestamps exist only for Blast Radius.
4. **Dense transitions** were extracted (±0.6 s at 0.2 s steps for all 89 events) and counted, but individual transition frames were characterized via scene scores and frame-diff series rather than visual inspection (limitation 1).
5. **Music identification** (track/genre) was out of scope; characterization is spectral (band energies, gaps) only.
6. Kick_Off's 96 kHz audio track and Blast Radius's 60 fps source are noted; no audio sample-rate or resampling artifacts were corrected.

## Cleanup

All temporary images and audio were removed after analysis: `frames_1fps/`, `dense_transitions/`, `sheets_1fps/`, `sheets_dense/` (663 + 623 JPEGs, 60 sheets) and both WAV sets per video. Peak on-disk usage during analysis was ≈0.45 GiB (under the 1 GiB cap). Retained (text/JSON only, ≈3 MB): per-video `probe.json`, `scene_metadata.txt`, `transition_events.json`, `ebur128.log`, `frame_audio_stats.json`, `ocr_1fps.txt`, `transcript_*.json/.txt`, `source_path.txt`. Source videos and `/root/Parry` untouched.
