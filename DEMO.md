# Parry demo recording

The submitted demo video is produced by the project owner **after the build is final**, as
planned. The repository deliberately contains no pre-made MP4, and Git ignores the recording
outputs (see `.gitignore`). The recorder is retained and reproducible so the final video can be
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

Raw WebM and per-run directories are ignored by Git; the finished MP4 is ignored until it is deliberately committed for submission.

## Requirements for the final video

- Under three minutes.
- Public YouTube upload after the final build.
- No invented measurements: the QNX figures shown are from a real SDP build and QEMU target run, and the host figures are from a real host run. The two are never mixed.
