#!/usr/bin/env python3
"""Assemble the deterministic Parry film from real captures and MG segments.

The app is not built or modified by this script. Picture, captions and audio are driven
by src/timeline.json. All intermediate work is disposable; final deliverables go to out/.

usage: python3 demo-video/src/assemble.py [--force]
"""
from __future__ import annotations

import argparse
import hashlib
import json
import os
from pathlib import Path
import subprocess
import sys

ROOT = Path(__file__).resolve().parents[1]
WORK = ROOT / "work"
OUT = ROOT / "out"
FPS = 30


def run(cmd: list[str], *, quiet: bool = False) -> None:
    print("+", " ".join(str(x) for x in cmd), flush=True)
    subprocess.run([str(x) for x in cmd], check=True,
                   stdout=subprocess.DEVNULL if quiet else None)


def ass_time(seconds: float) -> str:
    cs = int(round(seconds * 100))
    h, cs = divmod(cs, 360000)
    m, cs = divmod(cs, 6000)
    s, cs = divmod(cs, 100)
    return f"{h}:{m:02d}:{s:02d}.{cs:02d}"


def ass_text(text: str) -> str:
    return text.replace("\n", r"\N").replace("{", r"\{").replace("}", r"\}")


def make_ass(timeline: dict) -> Path:
    header = """[Script Info]
Title: Parry demo evidence furniture
ScriptType: v4.00+
PlayResX: 1920
PlayResY: 1080
WrapStyle: 2
ScaledBorderAndShadow: yes

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Step,IBM Plex Mono,22,&H00BBB2A7,&H000000FF,&H00100D0A,&H00100D0A,0,0,0,0,100,100,2,0,1,1,1,7,96,96,34,1
Style: Evidence,IBM Plex Mono,20,&H008D8374,&H000000FF,&H00100D0A,&H00100D0A,0,0,0,0,100,100,1,0,1,1,1,9,96,96,34,1
Style: Title,Instrument Sans,44,&H00F4F0EA,&H000000FF,&H00100D0A,&H00100D0A,0,0,0,0,100,100,0,0,1,2,2,7,96,96,86,1
Style: Plate,IBM Plex Mono,25,&H00F4F0EA,&H000000FF,&H00100D0A,&H00100D0A,0,0,0,0,100,100,1,0,3,11,0,1,96,96,72,1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
"""
    lines = [header]
    for seg in timeline["segments"]:
        start = float(seg["start"])
        end = start + float(seg["duration"])
        # The closing mark owns the frame; no furniture competes with it.
        if seg["id"] == "S8":
            continue
        entries = [
            ("Step", seg["step"], start + 0.10, end - 0.10, 180),
            ("Evidence", seg["evidence"], start + 0.20, end - 0.10, 180),
            ("Plate", seg["plate"], start + 0.35, end - 0.15, 160),
        ]
        if seg.get("title") and seg["id"] != "S7C":
            entries.append(("Title", seg["title"], start + 0.35, end - 0.20, 180))
        for style, text, a, b, fade in entries:
            if not text:
                continue
            lines.append(
                f"Dialogue: 0,{ass_time(a)},{ass_time(b)},{style},,0,0,0,,"
                + r"{\fad(" + f"{fade},{fade}" + ")}" + ass_text(text) + "\n"
            )
    path = ROOT / "src" / "overlays.ass"
    path.write_text("".join(lines))
    return path


def build_picture(timeline: dict, force: bool) -> Path:
    seg_dir = WORK / "segments"
    seg_dir.mkdir(parents=True, exist_ok=True)
    concat = WORK / "concat.txt"
    entries = []
    for seg in timeline["segments"]:
        src = ROOT / seg["source"]
        if not src.exists():
            raise FileNotFoundError(src)
        dest = seg_dir / f"{seg['id']}.mp4"
        duration = float(seg["duration"])
        if force or not dest.exists() or dest.stat().st_mtime < src.stat().st_mtime:
            vf = ["fps=30", "scale=1920:1080:flags=lanczos", "setsar=1"]
            if seg.get("pad_end"):
                # tpad must precede setpts in this FFmpeg build; the output is still cut
                # exactly to the composition length afterwards.
                vf.append(f"tpad=stop_mode=clone:stop_duration={seg['pad_end'] + 0.2}")
            vf.append("setpts=PTS-STARTPTS")
            if seg.get("fade_in"):
                vf.append(f"fade=t=in:st=0:d={seg['fade_in']}")
            vf.append("format=yuv420p")
            run([
                "ffmpeg", "-nostdin", "-v", "error", "-y", "-i", src,
                "-vf", ",".join(vf), "-t", duration, "-an",
                "-c:v", "libx264", "-preset", "medium", "-crf", "16",
                "-pix_fmt", "yuv420p", "-r", "30", "-movflags", "+faststart", dest,
            ])
        entries.append(f"file '{dest.as_posix()}'")
        probe = subprocess.run([
            "ffprobe", "-v", "error", "-count_frames", "-select_streams", "v:0",
            "-show_entries", "stream=nb_read_frames,width,height,r_frame_rate",
            "-show_entries", "format=duration", "-of", "json", dest,
        ], check=True, capture_output=True, text=True)
        data = json.loads(probe.stdout)
        frames = int(data["streams"][0]["nb_read_frames"])
        expected = int(round(duration * FPS))
        if frames != expected:
            raise RuntimeError(f"{seg['id']}: {frames} frames, expected {expected}")
        print(f"{seg['id']}: {frames} frames verified", flush=True)
    concat.write_text("\n".join(entries) + "\n")
    picture = WORK / "picture.mp4"
    run(["ffmpeg", "-nostdin", "-v", "error", "-y", "-f", "concat", "-safe", "0",
         "-i", concat, "-c", "copy", "-movflags", "+faststart", picture])
    return picture


def build_audio(timeline: dict, force: bool) -> Path:
    audio = ROOT / "audio"
    processed = audio / "processed"
    processed.mkdir(exist_ok=True)
    # Each scene gets the same cleanup and loudness target. Raw Piper takes stay immutable.
    for item in timeline["narration"]:
        scene = item["id"]
        raw = audio / "vo" / f"{scene}.wav"
        dest = processed / f"{scene}.wav"
        if force or not dest.exists() or dest.stat().st_mtime < raw.stat().st_mtime:
            run(["ffmpeg", "-nostdin", "-v", "error", "-y", "-i", raw, "-af",
                 "aresample=48000,aformat=channel_layouts=stereo,highpass=f=65,"
                 "lowpass=f=12000,loudnorm=I=-18:TP=-2:LRA=7,asetpts=PTS-STARTPTS",
                 "-c:a", "pcm_s16le", dest])
    # Preserve the selected, un-looped source excerpt as a deliverable.
    music = timeline["music"]
    music_wav = audio / "music.wav"
    run(["ffmpeg", "-nostdin", "-v", "error", "-y", "-ss", music["offset"],
         "-i", ROOT / music["file"], "-t", timeline["duration"], "-af",
         "aresample=48000,aformat=channel_layouts=stereo,asetpts=PTS-STARTPTS",
         "-c:a", "pcm_s16le", music_wav], quiet=True)

    narration_wav = audio / "narration.wav"
    cmd = ["ffmpeg", "-nostdin", "-v", "error", "-y"]
    for item in timeline["narration"]:
        cmd += ["-i", processed / f"{item['id']}.wav"]
    filters = []
    labels = []
    for i, item in enumerate(timeline["narration"]):
        delay = int(round(float(item["start"]) * 1000))
        filters.append(f"[{i}:a]adelay={delay}:all=1[v{i}]")
        labels.append(f"[v{i}]")
    filters.append("".join(labels) + f"amix=inputs={len(labels)}:normalize=0,"
                   f"apad,atrim=duration={timeline['duration']}[narr]")
    cmd += ["-filter_complex", ";".join(filters), "-map", "[narr]",
            "-c:a", "pcm_s16le", narration_wav]
    run(cmd, quiet=True)

    # Original, documented SFX only. Their timings come from measured picture events.
    for name in ("tick", "impact", "type"):
        if not (audio / "sfx" / f"{name}.wav").exists():
            raise FileNotFoundError(f"run src/score.py to create {name}.wav")
    mix = audio / "mix.wav"
    cmd = ["ffmpeg", "-nostdin", "-v", "error", "-y", "-i", music_wav,
           "-i", narration_wav, "-i", audio / "sfx" / "tick.wav",
           "-i", audio / "sfx" / "impact.wav", "-i", audio / "sfx" / "type.wav"]
    # tick: interception, limit, pass; impact: actual veto; type: closing mark.
    filters = [
        "[0:a]volume=0.50[music]",
        "[1:a]asplit=2[nar][side]",
        "[music][side]sidechaincompress=threshold=0.025:ratio=8:attack=20:release=350[duck]",
        f"[2:a]adelay=3000:all=1,volume=0.34[t0]",
        f"[2:a]adelay=60500:all=1,volume=0.30[t1]",
        f"[2:a]adelay=72500:all=1,volume=0.26[t2]",
        f"[3:a]adelay=38500:all=1,volume=0.36[hit]",
        f"[4:a]adelay=136500:all=1,volume=0.24[mark]",
        "[nar][duck][t0][t1][t2][hit][mark]amix=inputs=7:normalize=0,"
        "alimiter=limit=0.89:attack=5:release=60,loudnorm=I=-16:TP=-1.0:LRA=9,"
        f"apad,atrim=duration={timeline['duration']}[mix]",
    ]
    cmd += ["-filter_complex", ";".join(filters), "-map", "[mix]",
            "-ar", "48000", "-ac", "2", "-c:a", "pcm_s16le", mix]
    run(cmd, quiet=True)
    return mix


def validate_timeline(timeline: dict) -> None:
    cursor = 0.0
    for seg in timeline["segments"]:
        if abs(float(seg["start"]) - cursor) > 1e-6:
            raise ValueError(f"gap or overlap at {seg['id']}: {seg['start']} != {cursor}")
        cursor += float(seg["duration"])
    if abs(cursor - float(timeline["duration"])) > 1e-6:
        raise ValueError(f"segments total {cursor}, timeline {timeline['duration']}")


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--force", action="store_true")
    args = parser.parse_args()
    timeline = json.loads((ROOT / "src" / "timeline.json").read_text())
    validate_timeline(timeline)
    WORK.mkdir(exist_ok=True)
    OUT.mkdir(exist_ok=True)
    picture = build_picture(timeline, args.force)
    ass = make_ass(timeline)
    mix = build_audio(timeline, args.force)
    final = OUT / "parry-demo.mp4"
    run(["ffmpeg", "-nostdin", "-v", "error", "-y", "-i", picture, "-i", mix,
         "-vf", f"ass={ass.as_posix()}", "-t", timeline["duration"],
         "-c:v", "libx264", "-preset", "slow", "-crf", "17", "-pix_fmt", "yuv420p",
         "-r", "30", "-c:a", "aac", "-b:a", "192k", "-ar", "48000",
         "-movflags", "+faststart", final])
    digest = hashlib.sha256(final.read_bytes()).hexdigest()
    (OUT / "parry-demo.mp4.sha256").write_text(f"{digest}  parry-demo.mp4\n")
    print(f"DONE {final} sha256={digest}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
