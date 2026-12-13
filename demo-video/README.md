# Parry demo video — production directory

Everything in this directory is production-only. It does not change Parry’s application
code, build, package files or `.env` files. The source branch is `demo-video`.

## Final deliverable

- `out/parry-demo.mp4` — 154.000 s, 1920×1080, 30 fps, H.264 + AAC.
- `out/parry-demo.mp4.sha256` — SHA-256 of the delivered MP4.
- `out/qa/` — automated chronological QA records and 13 contact sheets.

## Reproduce the film

Run from the repository root. Do **not** touch the app; the recorder starts its own local
native simulator, bridge and production Next.js server.

```bash
# 1. Real console/3D/benchmark captures
PLAYWRIGHT_BROWSERS_PATH="$PWD/.playwright-browsers" \
  node demo-video/src/capture-app.mjs

# 2. Deterministic motion-graphics scenes
PLAYWRIGHT_BROWSERS_PATH="$PWD/.playwright-browsers" \
  node demo-video/src/render-mg.mjs hook stakes diagram terminal data arch scope end

# 3. Voice. The 109 MB model is not committed; fetch it once if you need to regenerate.
curl -fL --retry 2 -o demo-video/audio/voices/en_GB-cori-high.onnx \
  'https://huggingface.co/rhasspy/piper-voices/resolve/main/en/en_GB/cori/high/en_GB-cori-high.onnx?download=true'
# Existing takes are resumable; pass only the scenes to regenerate.
python3 demo-video/src/vo.py --only S7 S8

# 4. Original SFX atoms
python3 demo-video/src/sfx.py

# 5. Picture, overlays, music, ducking, SFX and final mux
python3 demo-video/src/assemble.py --force

# 6. QA. Full pass is possible; the batched form avoids the sandbox execution limit.
python3 demo-video/src/qa.py --start 0 --end 40
python3 demo-video/src/qa.py --start 40 --end 80
python3 demo-video/src/qa.py --start 80 --end 120
python3 demo-video/src/qa.py --start 120 --end 154
python3 demo-video/src/qa.py --collect
```

`src/timeline.json` is the single source of truth for scene starts, durations, captions,
evidence labels, narration placement and the music excerpt.

## Tool versions used

- Node.js v26.13.1; npm 11.20.0
- Playwright 1.65.2
- FFmpeg / FFprobe 7.1.5-0+deb13u1
- Python 3.13.18; Piper TTS 1.9.1
- Tesseract 5.5.0
- numpy 2.5.4, scipy 1.18.1, librosa 1.1.1/1.0.1, Pillow 13.0.0, faster-whisper 1.2.1
- git 2.47.3

## Notes

- No Parry application file is modified by this directory.
- The voice model is not committed; its source/licence is in
  `audio/VOICE-LICENSE.md`.
- The music is a single un-looped excerpt of a CC BY 4.0 recording; see
  `audio/MUSIC.md`.
- Intermediate renders are disposable in `work/`; delete them if space is tight.
