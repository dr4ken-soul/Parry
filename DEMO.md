# Parry demo recording

The demo video is **recorded** against the final build: 94.5 seconds, 1920×1080, 3.2 MB.
It drives the production Next.js build through the real Node bridge to the native simulator, so
every decision, verdict and latency figure in the video comes from a real run. The finished MP4
is kept out of Git on purpose (see `.gitignore`) and is uploaded to YouTube for the submission.

## How to re-record

The recorder script is retained and reproducible:

```bash
PLAYWRIGHT_BROWSERS_PATH="$PWD/.playwright-browsers" node scripts/record-demo.mjs
ffmpeg -y -i artifacts/parry-demo.webm -an -c:v libx264 -preset medium \
  -crf 23 -pix_fmt yuv420p -movflags +faststart artifacts/parry-demo.mp4
ffprobe -v error -show_entries format=duration,size -of json artifacts/parry-demo.mp4
```

Recorded output of the final build: `duration 94.48`, `size 3,239,916` bytes.

It drives the production Next.js build through the real Node bridge to the native simulator: live landing, 3D pipeline, live console, collision scenario with automatic veto evidence, scenario stop, stress request controls, benchmarks, docs and footer.

Raw WebM and per-run directories are ignored by Git; the finished MP4 is ignored until it is deliberately committed for submission.

## Requirements for the final video

- Under three minutes.
- Public YouTube upload after the final build.
- No invented measurements: the QNX figures shown are from a real SDP build and QEMU target run, and the host figures are from a real host run. The two are never mixed.
