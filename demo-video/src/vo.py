#!/usr/bin/env python3
"""Generate the demo voice-over with Piper and place each line on the film timeline.

Reads `src/narration.md`, renders every scene's block with the en_GB-alan voice, measures
the real duration of each take, and writes:
  audio/vo/<scene>.wav      raw generated take (deliverable)
  audio/vo-lineup.json      measured durations + the placement chosen on the timeline

usage: python3 src/vo.py [--rate 1.0]
"""
from __future__ import annotations

import json
import re
import subprocess
import sys
from pathlib import Path

import numpy as np

ROOT = Path(__file__).resolve().parents[1]
VO_DIR = ROOT / "audio" / "vo"
VO_DIR.mkdir(parents=True, exist_ok=True)
MODEL = ROOT / "audio" / "voices" / "en_GB-cori-high.onnx"

# Scene start times on the film timeline (seconds). Narration is placed just after the
# scene's visual entry, with a beat of air before the first word.
SCENE_STARTS = {
    "S1": 0.6, "S2": 8.6, "S3": 22.4, "S4": 32.6,
    "S5": 55.9, "S6": 82.6, "S7": 107.4, "S8": 134.4,
}
# Hard end of each scene: narration must finish before it.
SCENE_ENDS = {
    "S1": 8.0, "S2": 22.0, "S3": 32.0, "S4": 55.5,
    "S5": 82.0, "S6": 107.0, "S7": 134.0, "S8": 154.0,
}


def parse_narration(path: Path) -> dict[str, str]:
    text = path.read_text()
    blocks = re.findall(r"^## (S\d) — [^\n]+\n\n(.*?)(?=\n## |\Z)", text, re.S | re.M)
    out = {}
    for scene, body in blocks:
        lines = [l.strip() for l in body.strip().splitlines() if l.strip()]
        out[scene] = " ".join(lines)
    return out


def duration(path: Path) -> float:
    raw = subprocess.run(
        ["ffmpeg", "-nostdin", "-v", "error", "-i", str(path), "-f", "f32le", "-ac", "1", "-ar", "22050", "-"],
        capture_output=True).stdout
    return len(raw) / 4 / 22050


def main() -> int:
    rate = 1.0
    if "--rate" in sys.argv:
        rate = float(sys.argv[sys.argv.index("--rate") + 1])
    only = set(sys.argv[sys.argv.index("--only") + 1:]) if "--only" in sys.argv else set()

    lines = parse_narration(ROOT / "src" / "narration.md")
    lineup, problems = {}, []
    for scene, text in lines.items():
        out = VO_DIR / f"{scene}.wav"
        if not only or scene in only:
            proc = subprocess.run(
                ["piper", "-m", str(MODEL), "-f", str(out), "--length_scale", str(rate)],
                input=text.encode(), capture_output=True)
            if proc.returncode != 0 or not out.exists():
                problems.append(f"{scene}: piper failed: {proc.stderr.decode()[:200]}")
                continue
        if not out.exists():
            problems.append(f"{scene}: no raw take; run with --only {scene}")
            continue
        dur = duration(out)
        start = SCENE_STARTS[scene]
        end = start + dur
        fits = end <= SCENE_ENDS[scene]
        words = len(text.split())
        lineup[scene] = {
            "file": f"audio/vo/{scene}.wav",
            "text": text,
            "duration_s": round(dur, 3),
            "start_s": start,
            "end_s": round(end, 3),
            "words": words,
            "wpm": round(words / dur * 60, 1),
            "scene_end_s": SCENE_ENDS[scene],
            "fits_scene": fits,
            "headroom_s": round(SCENE_ENDS[scene] - end, 3),
        }
        flag = "ok " if fits else "OVER"
        print(f"{flag} {scene}: {dur:5.2f}s  {words:3d} words  {words/dur*60:5.1f} wpm  "
              f"place {start:6.2f}-{end:6.2f}  headroom {SCENE_ENDS[scene]-end:+5.2f}s")

    (ROOT / "audio" / "vo-lineup.json").write_text(json.dumps(lineup, indent=2) + "\n")
    if problems:
        print("\nPROBLEMS:")
        for p in problems:
            print(" -", p)
        return 1
    over = [s for s, v in lineup.items() if not v["fits_scene"]]
    print("\nover-length scenes:", over or "none")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
