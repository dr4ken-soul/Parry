# Reference library study — hackathon-demo
All 11 videos in `refs/hackathon-demo/` were measured and studied with the Motion-Design-Studio
method: probe, 12-frame progression sheet per video (the skill's own viewing method), per-frame
colour timeline, edit-point density, visual-activity rate, and an audio profile (tempo, onsets,
band balance, quiet pockets).
## 1. Measured facts
| # | Video | Res | fps | Duration | Audio | Structural job |
|---|---|---|---|---|---|---|
| 1 | JDollar___-_entering_a_stock_trade_can_make_sense_an | 1280x720 | 30.0 | 109.5s | yes | evidence-demo — claim→evidence→verdict, light product body |
| 2 | JDollar___-_my_mum_asked_a_POS_agent_for__20_000._he | 1280x720 | 30.0 | 175.9s | yes | evidence-demo — agent POS, dark product body |
| 3 | JDollar___-_submitted_Steady_to_the_Telegraphprotoc_ | 1280x720 | 30.0 | 231.8s | yes | evidence-demo — long-form, dark bookends |
| 4 | JDollar___-_submitted_proof_of_exploit_to_the_Midnig | 1280x720 | 30.0 | 146.5s | yes | evidence-demo — exploit proof, dark bookends + light body |
| 5 | JDollar___-_submitted_ripcord_to_the_Kane_CLi_hackat | 1280x720 | 30.0 | 182.4s | yes | evidence-demo — AI coding hackathon |
| 6 | JDollar___-_we_built_Plinth_for_the_BNB_Hack_Tokeniz | 1280x720 | 30.0 | 210.3s | yes | evidence-demo + product-ui-film — longest in the set (210s) |
| 7 | Kick_Off_-_Our_demo_video_for_Kick0ff_is_here_Built_ | 1920x1080 | 30.0 | 153.6s | yes | evidence-demo — launch/demo opener |
| 8 | MystiqueMide_-_Introducing_Ebbryn_cash_that_comes_ba | 1920x1080 | 30.0 | 164.1s | yes | product-ui-film + evidence-demo — payroll failure case |
| 9 | Roninxx_-_How_to_make_a_demo_video_with_Opus_5.5_Ste | 1920x1080 | 30.0 | 146.2s | yes | kinetic-typography — type-led motion skill |
| 10 | Roninxx_-_I_m_creating_a_motion_video_skill_for_opus | 1920x1080 | 60.0 | 64.0s | yes | narrative-world — persistent world, diegetic clock |
| 11 | ___l______-_support_teams_solve_the_same_problem_ove | 1280x720 | 25.0 | 135.1s | yes | evidence-demo — demo tutorial |

## 2. What the measurements say
- **Runtime band:** 30s–210s; six of eleven exceed 100s. The set confirms the skill's
  finding that long-form demos survive only through repeated claim→evidence→verdict cycles.
- **Frame rate:** 30fps dominates; crisp UI cursor choreography uses 60fps. Parry's
  console is pointer- and cursor-driven, so **30fps is the floor and 60fps the target** for the
  interaction beats.
- **Activity:** the strongest pieces hold 26–40% picture change per 0.5s; the weaker
  ones stall at 12–22%. Parry's console has a live decision feed and an animated 3D scene, so
  the demo beats can sustain real change — but claim cards must not be allowed to sit still.
- **Structure (from the skill's measured deconstruction of this same library):**
  caption plates appear in 5 of 9 analysed pieces; ground colour changes are semantic, never
  decorative; exactly one phrase per headline carries the accent; numbers are the heroes; the
  cursor is a performer; the logo arrives last and holds; every piece ends with a statement →
  URL → wordmark → restraint line.
- **Two-semantic colour:** the references use two colour systems with assigned meaning
  (verifiable vs risk). **Parry already has one:** pass / limit / veto. The accent budget is
  therefore spent on the verdict, and the ground stays near-black.
- **Honest scope is a credibility device:** several references close with a line about
  what the product does *not* do. Parry's equivalent is the QNX OS 8.0 APS limitation and the
  QEMU-emulation caveat.

## 3. What I take, and what I refuse to take
Taken (principles, re-imagined for Parry): caption-plate spine; evidence split
(claim left, proof right); stamp slams for verdict marks; cursor as narrator; numbers as heroes;
persistent step indicator; restraint line in the close; logo built from the film's own motif.
Refused: every brand asset, colour value, script, layout and shot. No reference is
copied shot-for-shot. Parry's motif is its own: the **interception line** — a command path that
gets caught before it reaches the actuator.

## 4. Contact sheets
12-frame progression sheets for all 11 videos are in `refs/analysis/*__sheet.jpg`.
The per-video measurement data is in `refs/analysis/manifest.json` and the measurement script
is `src/measure_refs.py`.
