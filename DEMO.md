# Parry demo recording

The submitted demo video is published: **https://youtu.be/KjAqP_Woa80**, 2 min 34 s, public.
The repository deliberately contains no pre-made MP4, and Git ignores the recording
outputs (see `.gitignore`). The recorder and the production notes are retained so the film can be
produced the same way every time.

## How to record

The recorder script is retained and reproducible:

```bash
PLAYWRIGHT_BROWSERS_PATH="$PWD/.playwright-browsers" node scripts/record-demo.mjs
ffmpeg -y -i artifacts/parry-demo.webm -an -c:v libx264 -preset medium \
  -crf 23 -pix_fmt yuv420p -movflags +faststart artifacts/parry-demo.mp4
ffprobe -v error -show_entries format=duration,size -of json artifacts/parry-demo.mp4
```

The recording must stay under three minutes, must show the real console and a real veto, and
must not mix host and QNX figures.

It drives the production Next.js build through the real Node bridge to the native simulator: live landing, 3D pipeline, live console, collision scenario with automatic veto evidence, scenario stop, stress request controls, benchmarks, docs and footer.

Raw WebM and per-run directories are ignored by Git; the finished MP4 stays out of the repository. The published file is the YouTube upload.

## What was delivered

- 2 min 34 s, under the three-minute limit.
- Public YouTube upload: https://youtu.be/KjAqP_Woa80
- No invented measurements: the QNX figures shown are from a real SDP build and QEMU target run, and the host figures are from a real host run. The two are never mixed.
- The live console in the film is the server target and is labelled `SERVER LIVE, not a QNX target` on screen. The QNX figures are presented separately as target measurements.
- Captions on every shot, so the film works muted.
