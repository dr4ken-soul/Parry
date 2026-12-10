# Parry demo recording

## Artifact

- **File:** `artifacts/parry-demo.mp4`
- **Duration:** 106.4 seconds (1:46.4), under the three-minute submission limit.
- **Format:** H.264 MP4, 1920×1080, 25 fps, silent.
- **Source:** Playwright recording of the actual production Next.js build connected through the real Node bridge to the native Linux host simulator.
- **Generated:** 2026-12-10.

The recording shows the live landing page, real 3D pipeline, live console, collision scenario, automatic veto evidence, scenario stop, stress request controls, benchmark source data, documentation and footer. It is not a mock slideshow and contains no invented QNX measurements. The simulator is explicitly host telemetry; it is not represented as a QNX 8.0 target run.

## Reproduce

Install dependencies, build the app, install Chromium for Playwright, then run:

```bash
PLAYWRIGHT_BROWSERS_PATH="$PWD/.playwright-browsers" node scripts/record-demo.mjs
ffmpeg -y -i artifacts/parry-demo.webm -an -c:v libx264 -preset medium \
  -crf 23 -pix_fmt yuv420p -movflags +faststart artifacts/parry-demo.mp4
ffprobe -v error -show_entries format=duration,size -of json artifacts/parry-demo.mp4
```

The raw Playwright WebM and per-run video directory are ignored by Git. The compressed MP4 is committed.

## Verification performed

- `ffprobe` confirmed a 106.4-second duration and a readable MP4.
- A six-frame contact sheet was extracted at `artifacts/demo-contact-sheet.jpg`.
- Local OCR recovered application text from the sheet.
- FFmpeg black-frame detection found one 1.2-second dark interval around 29.04–30.24 seconds, during route/content transition; it did not report a sustained blank recording.
- The automated vision service was unavailable, so no claim of a complete visual review is made.

## Submission status

The video file is ready for upload. A public YouTube URL has **not** been created because no YouTube account or upload authorization is available in this sandbox. Upload `artifacts/parry-demo.mp4` as public or unlisted and add the resulting URL to the submission form.
