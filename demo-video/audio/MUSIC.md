# Music selection and licence record

## Selected bed

- **Track:** Deliberate Thought
- **Author:** Kevin MacLeod (incompetech.com)
- **Licence:** Creative Commons Attribution 4.0 International
  (<https://creativecommons.org/licenses/by/4.0/>)
- **Catalogue source:** <https://incompetech.com/music/royalty-free/index.html?isrc=USUAN1100261&Search=Search>
- **Reachable mirror used for this production:** OpenAlarm ringtone asset
  <https://raw.githubusercontent.com/gretzke/open-alarm/main/OpenAlarm/Resources/Ringtones/ringtone_dawn_deliberatethought_full.m4a>
  (AAC 128 kbps stereo, 44.1 kHz, 177.456 s). The mirror’s own attribution ledger is
  `audio/candidates/SOURCES-open-alarm.md`.
- **File used:** `audio/candidates/dawn_deliberatethought.m4a`
- **Edit for this film:** one continuous excerpt, 23.456 s → 177.456 s of the source
  recording, i.e. exactly 154 s. No looping, no pitch shift, no additional music generation.
  It ends on the recording’s own ending rather than a manufactured fade.
- **Attribution in film:** end card shows
  `MUSIC Deliberate Thought · Kevin MacLeod (incompetech.com)` and
  `CC BY 4.0 · source excerpt preserves the original ending`.

## Candidates compared

| File | Track / author | Duration | Peak | RMS | Spectral centroid | Onsets/s | Last 5 s RMS | Decision |
|---|---|---:|---:|---:|---:|---:|---:|---|
| `dawn_deliberatethought.m4a` | Deliberate Thought / Kevin MacLeod | 177.47 s | 0.637 | −21.9 dB | 415 Hz | 3.646 | −55.2 dB | **selected** |
| `dawn_dreamculture.m4a` | Dream Culture / Kevin MacLeod | 214.36 s | 0.781 | −19.8 dB | 1114 Hz | 2.668 | −42.6 dB | rejected: brighter and busier; the shorter excerpt would have needed a cut before its close |
| `dawn_lightthought.m4a` | Light Thought var 1 / Kevin MacLeod | 162.48 s | 0.798 | −20.3 dB | 468 Hz | 1.914 | −48.2 dB | rejected: competent but too close to a neutral backing bed for this film |
| `energetic_newerwave.m4a` | Newer Wave / Kevin MacLeod | 174.60 s | 1.000 | −15.3 dB | 2556 Hz | 5.240 | −27.0 dB | rejected: full-scale peak and high brightness; poor bed under technical narration |

Machine analysis is in `audio/candidates/analysis.json`.

## Listening limitation

This environment had no working audio playback or image-understanding endpoint during the
selection window. The candidate comparison therefore used measured duration, tempo, onset
density, spectral centroid, master peak, RMS energy and ending energy rather than a human
listening pass. The selected track’s measured ending is quiet and deliberate; the film also
uses sidechain ducking under narration.

## Rights summary

- CC BY 4.0 permits sharing and adaptation with attribution.
- Attribution is shown in the end card and recorded here.
- The mirror’s licence record and the original catalogue page are both cited above.
- The excerpt is not sold as a standalone music asset.
