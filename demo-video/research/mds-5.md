# Motion Design Studio scripts — complete review

**Completeness: 9/9 files read completely, including `requirements.txt`; no file was truncated.** Line counts below are logical source lines, including comments and blank lines.

| File | Lines |
|---|---:|
| `analyze_sound.py` | 198 |
| `beat_grid.py` | 22 |
| `blender_xfx.py` | 84 |
| `gradient_wipe.py` | 35 |
| `lib-analyze.mjs` | 129 |
| `make_ripomatic.py` | 137 |
| `requirements.txt` | 2 |
| `scan_sfx_refs.py` | 80 |
| `timing-grid.mjs` | 143 |

## `analyze_sound.py` — 198 lines

- **Purpose:** Analyse one library item's audio: duration, tempo, onsets, scene-cut/onset agreement, percussive share, dynamics, three-band spectral balance, quiet pockets, and up to eight classified transient/SFX hits.
- **Command:** `python3 scripts/analyze_sound.py [-L DIR|--library DIR] <slug>`
- **Inputs:** A single-segment `slug`; `videos/<slug>.mp4`, unless cached `frames/<slug>/audio.wav` exists; optional cut times in `frames/<slug>/scene/times.txt`. Library defaults to `MOTION_LIBRARY`, then `./motion-library`. Requires NumPy and `ffmpeg`; uses `librosa` for tempo when available, otherwise a NumPy autocorrelation fallback.
- **Outputs:** Writes `frames/<slug>/sound.json` and prints the same JSON. Audio extraction is mono, 22,050 Hz. If audio is absent or the WAV is under 10,000 bytes, the result is only the slug plus `audio: "none"`.
- **Pitfalls:** Slugs containing `/` or `..` are rejected. The WAV reader assumes 16-bit PCM and does not handle channel count or other sample widths. The `ffmpeg` extraction return code is not checked. Tempo/onset results are heuristic, especially on short or non-rhythmic audio. `times.txt` is optional, so cut metrics can be zero/null rather than evidence that cuts were analysed. Only the first five quiet pockets and eight strongest hits are retained.

## `beat_grid.py` — 22 lines

- **Purpose:** Estimate tempo with onset-autocorrelation and beat phase by best fit for a selected music window.
- **Command:** `python3 scripts/beat_grid.py <audio> [start_s] [dur_s]`
- **Inputs:** An audio path readable by `ffmpeg`; optional window start (default `0`) and duration (default `40` seconds). Requires NumPy and `ffmpeg`.
- **Outputs:** Stdout only: BPM, beat period, phase, and 80 beat times relative to the extracted window. No files are written. The header advises starting the bed at `start_s + phase` to place beat 1 on frame 1.
- **Pitfalls:** Tempo search is restricted to 95–180 BPM. Windows under 30 seconds only receive a reliability warning. There is little argument/audio validation: empty, very short, or silent input can break stacking, autocorrelation, `argmax`, or parabolic refinement. Phase fitting uses a fixed 38-beat-second horizon regardless of the requested window, and the 80 printed beats are not clipped to `dur_s`. The `ffmpeg` return code is not checked.

## `blender_xfx.py` — 84 lines

- **Purpose:** Shared Blender finishing helpers: `sweep` adds a left-to-right gradient reveal with a blue leading band to a text/image material; `retime` compresses scene timing and remaps image sequences to match.
- **Commands/API:** No standalone CLI. Import inside Blender Python and call `sweep(mat, f0, f1, edge=0.12)` or `retime(scene, k, workdir=/tmp/xfilm_seq)`.
- **Inputs:** For `sweep`, a Blender node material containing `TEX_IMAGE`, `EMISSION`, and `MIX_SHADER` nodes plus usable UVs. For `retime`, a scene, global Blender actions/materials, a scale factor `k` (`<1` means faster), and numbered image sequences. Requires Blender's `bpy` environment.
- **Outputs:** Mutates shader nodes, keyframes, scene `frame_end`, image paths, and image-user timing in place. `retime` creates remapped symlink folders (default under the system temp directory as `xfilm_seq`), reloads images, and prints `RETIME ...`; it does not render or save a `.blend` itself.
- **Pitfalls:** `sweep` uses `next(...)`, so missing expected nodes raise `StopIteration`. `retime` processes **all** `bpy.data.actions` and eligible materials, not only objects in the supplied scene. It assumes sequence filenames end in digits plus an extension and that matching frame lists are nonempty. `k` is not validated; zero/negative values are unsafe. Symlink support is required. Its directory name uses Python's process-dependent `hash(d)`, and stale files in a reused work directory are not globally cleaned. Compatibility depends on Blender's layered-action/channelbag API, with a legacy `action.fcurves` path also included.

## `gradient_wipe.py` — 35 lines

- **Purpose:** Render a full-screen white-to-blue gradient wipe from the tail of clip A to the head of clip B while both underlying clips continue moving.
- **Command:** `python3 scripts/gradient_wipe.py <clip_a> <clip_b> <frames> <out.mp4>`
- **Inputs:** Two video paths and a frame count. Requires NumPy, `ffmpeg`, and `ffprobe`. Processing is fixed at 1920×1080, 30 fps; clip A supplies its final N frames and clip B its first N frames.
- **Outputs:** Overwrites/writes H.264 `out.mp4` (`libx264`, CRF 12, yuv420p), N frames long, without audio; prints `wipe N`.
- **Pitfalls:** An alternate header line says `make_wipe.py`, but the actual file is `gradient_wipe.py`. Scaling does not preserve aspect ratio. Entire decoded frame windows and float intermediates are held in memory, so long wipes are very memory-intensive. Missing/undecodable frames can make reshape or empty-frame padding fail; N and argument count are not validated. Short clips are padded by repeating the final decoded frame, while a clip with zero decoded frames fails. Encoder/process return codes are not checked.

## `lib-analyze.mjs` — 129 lines

- **Purpose:** Batch-probe a directory of motion-design videos and produce metadata, sampled average-colour runs, per-video frame grabs, and 4-column contact sheets.
- **Command:** `node scripts/lib-analyze.mjs "<dir>" "<outDir>" [framesPerVideo]` (default: 12 frames per video).
- **Inputs:** Non-recursive, sorted `.mp4`, `.mov`, `.webm`, and `.mkv` files in `<dir>`. Requires Node.js plus `ffmpeg-static` and `ffprobe-static` installed under the current working directory's `node_modules`.
- **Outputs:** Creates `<outDir>/manifest.json`; per-video `<outDir>/<id>/00.jpg`, `01.jpg`, etc.; and `<outDir>/<id>__sheet.jpg` when tiling succeeds. Prints per-video metadata/colour runs and the manifest path. Probe failures are recorded in the manifest and skipped.
- **Pitfalls:** FFmpeg/ffprobe paths are hard-coded to Windows `.exe` builds (`ffmpeg.exe` and `win32/x64/ffprobe.exe`), despite the generic `.mjs` interface. The header promises “audio onsets,” but the implementation only probes audio metadata; it performs no onset analysis. The internal `meta.fps` field is mistakenly assigned `v.codec_name` (a later local FPS estimate is used for colour timing). Sanitized, 48-character IDs can collide, and each video's output subdirectory is recursively deleted before use. Frame-extraction errors are ignored while all requested filenames still enter `names`/`manifest.frames`, so sheets can fail or manifests can list missing frames. Full raw 1×1 RGB timelines are buffered with a 64 MiB cap; long/high-FPS clips can exceed it. Colour timing uses an estimated rounded FPS and samples every sixth colour entry. Absolute paths containing `%` are deliberately avoided only for the image-sequence tiling step.

## `make_ripomatic.py` — 137 lines

- **Purpose:** Build a normalized ripomatic from a shot list, check extracted segments for motion, optionally add trimmed background audio, and generate a 6×4 contact sheet.
- **Command:** `python3 scripts/make_ripomatic.py <shots_txt> <out_dir> [-L DIR|--library DIR] [--audio FILE] [--audio-gain-db DB]`
- **Inputs:** `shots.txt` lines in the form `<slug_or_abs_path> <start_s> <dur_s> | <note>`; blank lines and `#` comments are ignored. Relative slugs resolve to `<library>/videos/<slug>.mp4`. Library defaults to `MOTION_LIBRARY`, then `~/brain/motion-library`. Optional background audio defaults to -4 dB gain. Requires `ffmpeg` and `ffprobe`.
- **Outputs:** Writes/overwrites `<out_dir>/ripomatic.mp4` and `<out_dir>/ripomatic_sheet.jpg`. Video segments are scaled/padded to 1920×1080, 30 fps, yuv420p and concatenated without source audio. Optional music is trimmed to total duration, gain-adjusted, faded over the final 0.8 seconds, and encoded as AAC 192 kbps. Temporary normalized segments are deleted; progress, motion-hit counts, durations, and frame counts go to stdout/stderr.
- **Pitfalls:** Malformed lines with fewer than three fields are skipped, but invalid numeric values and missing files abort. Overlong shots are clamped rather than rejected; the minimum 0.2-second clamp can still exceed the remaining source near its end, and negative durations are not explicitly rejected. The motion check reports `motion_hits` but does not fail on frozen segments. Source audio is always discarded. A supplied `--audio` path that does not exist is silently treated as no audio. Fast `-ss` placement before `-i` can still be source/codec-sensitive for exact seek semantics. Concatenation uses stream copy after normalization, and output generation overwrites existing files.

## `requirements.txt` — 2 lines

- **Purpose:** Declare the two Python packages used by the audio tooling: `numpy` and `librosa`.
- **Command:** `python3 -m pip install -r scripts/requirements.txt` from the repository root (or pass this file's absolute path).
- **Inputs:** The two unversioned requirement lines; installation also resolves current transitive dependencies from the configured package index.
- **Outputs:** Installs/upgrades Python packages in the active environment and emits installer logs; it creates no project artifact itself.
- **Pitfalls:** Versions are unpinned, so installs are not reproducible. `analyze_sound.py` can fall back when `librosa` is unavailable even though it is listed here. This file does not install external `ffmpeg`/`ffprobe`, Node.js or the Node static-ffmpeg packages, or Blender/`bpy`; those must be supplied separately.

## `scan_sfx_refs.py` — 80 lines

- **Purpose:** Scan reference windows for spectral-flux SFX hits, classify them by spectrum and decay, save a video frame at each hit, and build per-reference horizontal sheets.
- **Command:** `MOTION_LIBRARY=/path/to/library python3 scripts/scan_sfx_refs.py <refs.txt> <out_dir>`
- **Inputs:** Non-comment `refs.txt` lines: `<slug or /absolute/path.mp4> <start_s> <dur_s> <what we borrow it for>` (the final description is optional). Relative slugs resolve under `MOTION_LIBRARY/videos/`, defaulting to `./motion-library/videos/`. Requires NumPy and `ffmpeg`.
- **Outputs:** Creates `<out_dir>/report.json`, up to ten strongest hit JPEGs per reference (`<slug>_NN_<time>.jpg`, listed chronologically), and `<out_dir>/sheet_<slug>.jpg` when hits exist. Prints hit times, classes, strength, centroid, and decay. Hit `t` values are relative to each analysis window; frame extraction adds the window start.
- **Pitfalls:** Reference-line field counts and numeric values are not validated, so malformed rows can abort the whole run. Slugs are only the first 24 characters of the source basename; duplicate/colliding slugs overwrite report entries and can overwrite frames/sheets. Decode failures and FFmpeg return codes are not checked. Detection/classification thresholds are heuristic, and silence or weak/transient-poor audio can yield no hits. Sheets force frames to 320×180 (potentially changing aspect ratio). Only ten hits per reference are retained.

## `timing-grid.mjs` — 143 lines

- **Purpose:** Calculate exact frame/beat/bar timing before timeline design, list bar boundaries, check cut offsets against nearest bars, and print beat-synced micro-motion guidance.
- **Commands:**
  - `node scripts/timing-grid.mjs --seconds 26.4 --fps 60 --bpm 150`
  - `node scripts/timing-grid.mjs --seconds 15 --fps 30 --bpm 128 --beats-per-bar 3`
  - `node scripts/timing-grid.mjs --seconds 26.4 --fps 60 --bpm 150 --cuts 3.2,8.0,12.8`
- **Inputs:** `--seconds` (default 30), `--fps` (default 60), `--bpm` (default 120), `--beats-per-bar` (default 4), and optional comma-separated `--cuts` in seconds. Requires only Node.js.
- **Outputs:** Stdout only: timing summary, whole-frame suitability note, bar map, optional cut verification/worst offset, micro-motion formulas, and beat-frame references for up to four bars. No files are written.
- **Pitfalls:** Seconds/FPS/BPM receive basic positive-number checks, but `--beats-per-bar` is not validated; zero or invalid values can produce nonsensical results or a nonterminating bar loop. FPS is parsed with `parseInt` despite decimal input not being explicitly rejected. Negative cuts are not rejected, and `toFrame` clamps only the upper boundary; cuts beyond duration can therefore produce misleading comparisons. Cut status is against bars, not arbitrary beats. Suggested whole-frame BPMs are drawn from a fixed shortlist, not all mathematically valid tempos. The output assumes the first beat is frame 0.
