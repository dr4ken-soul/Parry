#!/usr/bin/env python3
"""Measure the hackathon-demo reference library the way the Motion-Design-Studio
skill prescribes: probe every file, build a per-frame average-colour timeline,
extract floor-rounded scene-cut timestamps, measure the half-second visual
activity rate, and profile the audio (tempo, onsets, loudness, band balance,
quiet pockets).

Linux-adapted equivalent of the skill's scripts/lib-analyze.mjs plus
scripts/analyze_sound.py (those two are Windows-pinned to ffmpeg-static .exe).

usage: python3 measure_refs.py <video_dir> <out_dir>
"""
from __future__ import annotations

import json
import os
import subprocess
import sys
from pathlib import Path

import numpy as np

FPS_PROBE = 5           # sample rate for the colour/activity timeline
SR, HOP, NFFT = 22050, 256, 1024


def probe(path: Path) -> dict:
    out = subprocess.check_output([
        "ffprobe", "-v", "error", "-print_format", "json",
        "-show_format", "-show_streams", str(path),
    ]).decode()
    p = json.loads(out)
    v = next(s for s in p["streams"] if s["codec_type"] == "video")
    a = next((s for s in p["streams"] if s["codec_type"] == "audio"), None)
    num, den = (v.get("avg_frame_rate") or "30/1").split("/")
    fps = float(num) / float(den) if float(den) else 30.0
    return {
        "w": v["width"], "h": v["height"], "fps": round(fps, 3),
        "dur": float(p["format"]["duration"]),
        "vcodec": v["codec_name"],
        "audio": (f"{a['codec_name']} {a['channels']}ch {a['sample_rate']}Hz" if a else None),
        "mbps": round(float(p["format"].get("bit_rate", 0)) / 1e6, 2),
    }


def colour_timeline(path: Path, dur: float, rate: int = FPS_PROBE) -> np.ndarray:
    """Per-frame average colour, sampled at `rate` fps."""
    raw = subprocess.run([
        "ffmpeg", "-nostdin", "-v", "error", "-i", str(path),
        "-vf", f"fps={rate},scale=1:1:flags=area",
        "-f", "rawvideo", "-pix_fmt", "rgb24", "-",
    ], capture_output=True).stdout
    n = len(raw) // 3
    return np.frombuffer(raw[: n * 3], dtype=np.uint8).reshape(n, 3)


def picture_frames(path: Path, rate: int = FPS_PROBE) -> tuple[np.ndarray, np.ndarray]:
    """One decode serves both metrics: small RGB frames give the per-frame
    average colour (column means) and the greyscale picture-change signal."""
    raw = subprocess.run([
        "ffmpeg", "-nostdin", "-v", "error", "-i", str(path),
        "-vf", f"fps={rate},scale=64:36:flags=area",
        "-f", "rawvideo", "-pix_fmt", "rgb24", "-",
    ], capture_output=True).stdout
    n = len(raw) // (64 * 36 * 3)
    rgb = np.frombuffer(raw[: n * 64 * 36 * 3], dtype=np.uint8).reshape(n, 36, 64, 3)
    return rgb.mean(axis=(1, 2)).round().astype(np.uint8), rgb.mean(axis=3)


def scene_cuts(path: Path, dur: float, fps: float, threshold: float = 0.18) -> list[float]:
    """Floor-rounded scene-change timestamps (the skill's measurement rule)."""
    raw = subprocess.run([
        "ffmpeg", "-nostdin", "-v", "info", "-i", str(path),
        "-vf", f"scale=320:-2,select='gt(scene,{threshold})',showinfo", "-f", "null", "-",
    ], capture_output=True).stderr.decode(errors="replace")
    times = []
    for line in raw.splitlines():
        if "pts_time:" in line:
            try:
                times.append(float(line.split("pts_time:")[1].split()[0]))
            except (IndexError, ValueError):
                pass
    return [round(t, 2) for t in times]


def cut_candidates_from(frames: np.ndarray, rate: int = FPS_PROBE) -> list[float]:
    """Edit points inferred from picture change between sampled frames.
    Derived measurement (not ffmpeg scene detection): accurate to ~1/rate."""
    if len(frames) < 3:
        return []
    g = frames.astype(np.int16)
    if g.ndim == 4:
        g = g.mean(axis=3)
    delta = np.abs(np.diff(g, axis=0)).mean(axis=(1, 2))
    thresh = max(6.0, float(np.percentile(delta, 92)))
    out, last = [], -1e9
    for i, d in enumerate(delta):
        if d > thresh and (i - last) * (1.0 / rate) > 0.7:
            out.append(round((i + 1) / rate, 2))
            last = i
    return out


def activity_rate_from(frames: np.ndarray, rate: int = FPS_PROBE) -> dict:
    """Share of sampled frames whose *picture* changed, measured over 0.5 s
    windows (skill benchmark: 26-40% = strong motion, 12-22% = stalled)."""
    if len(frames) < 2:
        return {}
    delta = np.abs(np.diff(frames.astype(np.int16), axis=0)).mean(axis=(1, 2))
    changed = delta > 3.0
    win = max(1, int(rate * 0.5))
    windows = []
    for start in range(0, len(changed) - win + 1, win):
        windows.append(float(changed[start:start + win].mean() * 100))
    return {
        "sample_rate_fps": rate,
        "window_s": 0.5,
        "activity_pct_median": round(float(np.median(windows)), 1) if windows else None,
        "activity_pct_mean": round(float(np.mean(windows)), 1) if windows else None,
        "activity_pct_p90": round(float(np.percentile(windows, 90)), 1) if windows else None,
        "quiet_window_share_pct": round(float(np.mean([w < 5 for w in windows]) * 100), 1) if windows else None,
    }


def audio_profile(path: Path) -> dict:
    raw = subprocess.run([
        "ffmpeg", "-nostdin", "-v", "error", "-i", str(path),
        "-vn", "-ac", "1", "-ar", str(SR), "-f", "f32le", "-",
    ], capture_output=True).stdout
    if len(raw) < NFFT * 4:
        return {"audio": "none"}
    y = np.frombuffer(raw, dtype=np.float32)
    dur = len(y) / SR
    w = np.hanning(NFFT)
    n = 1 + (len(y) - NFFT) // HOP
    frames = np.lib.stride_tricks.as_strided(
        y, shape=(n, NFFT), strides=(y.strides[0] * HOP, y.strides[0]))
    spec = np.abs(np.fft.rfft(frames * w, axis=1))
    freqs = np.fft.rfftfreq(NFFT, 1.0 / SR)
    times = np.arange(n) * (HOP / SR)
    rms = np.sqrt(np.mean(frames ** 2, axis=1) + 1e-12)
    rdb = 20 * np.log10(rms + 1e-9)
    p90, p10 = float(np.percentile(rdb, 90)), float(np.percentile(rdb, 10))
    diff = np.maximum(0.0, np.diff(spec, axis=0, prepend=spec[:1]))
    oenv = diff.sum(axis=1)
    oenv = oenv / (oenv.max() + 1e-9)
    thr = float(np.median(oenv)) + 0.16
    onsets, last = [], -int(0.09 * SR / HOP)
    for i in range(1, len(oenv) - 1):
        if oenv[i] > thr and oenv[i] >= oenv[i - 1] and oenv[i] >= oenv[i + 1]:
            if i - last >= int(0.09 * SR / HOP):
                onsets.append(i); last = i
    onset_times = times[onsets]
    # tempo: librosa when available, else autocorrelation over 65-175 BPM
    try:
        import librosa
        bpm = float(np.atleast_1d(librosa.feature.tempo(onset_envelope=oenv, sr=SR, aggregate=np.median))[0])
    except Exception:
        bpm = 0.0
    ac = np.correlate(oenv - oenv.mean(), oenv - oenv.mean(), mode="full")[len(oenv) - 1:]
    fps = SR / HOP
    lo, hi = int(fps * 60 / 175), int(fps * 60 / 65)
    lag = lo + int(np.argmax(ac[lo:hi])) if hi > lo else lo
    if not bpm:
        bpm = 60 * fps / max(1, lag)
    tot = float(np.sum(spec ** 2)) + 1e-9
    quiet = rdb < (p90 - 18)
    pockets, start_q = [], None
    for i, q in enumerate(quiet):
        if q and start_q is None:
            start_q = times[i]
        elif not q and start_q is not None:
            if times[i] - start_q >= 0.35:
                pockets.append([round(float(start_q), 2), round(float(times[i]), 2)])
            start_q = None
    if start_q is not None and dur - start_q >= 0.35:
        pockets.append([round(float(start_q), 2), round(float(dur), 2)])
    return {
        "audio": "yes",
        "duration_s": round(dur, 2),
        "tempo_bpm_estimate": round(float(bpm), 1),
        "onsets_per_s": round(len(onset_times) / dur, 2),
        "strong_hits_per_10s": round(len(onset_times) / dur * 10, 1),
        "dynamic_range_db": round(p90 - p10, 1),
        "bands": {
            "bass_lt250": round(float(np.sum(spec[:, freqs < 250] ** 2) / tot), 2),
            "mid_250_2500": round(float(np.sum(spec[:, (freqs >= 250) & (freqs < 2500)] ** 2) / tot), 2),
            "high_gt2500": round(float(np.sum(spec[:, freqs >= 2500] ** 2) / tot), 2),
        },
        "quiet_pockets_s": pockets[:6],
    }


def loudness(path: Path) -> dict:
    raw = subprocess.run([
        "ffmpeg", "-nostdin", "-i", str(path), "-af", "ebur128=peak=true", "-f", "null", "-",
    ], capture_output=True).stderr.decode(errors="replace")
    i_f = i_t = i_l = peak = None
    for line in raw.splitlines():
        s = line.strip()
        if s.startswith("I:"):
            parts = s.replace("LUFS", "").split()
            try:
                if len(parts) >= 2:
                    i_f = float(parts[0])
                    if len(parts) >= 5:
                        i_t = float(parts[2]); i_l = float(parts[4])
            except ValueError:
                pass
        if s.startswith("Peak:"):
            try:
                peak = float(s.split()[1])
            except (IndexError, ValueError):
                pass
    return {"integrated_lufs": i_f, "true_peak_dbtp": peak, "lra_lu": i_l}


def main() -> int:
    src, out = Path(sys.argv[1]), Path(sys.argv[2])
    out.mkdir(parents=True, exist_ok=True)
    videos = sorted(src.glob("*.mp4"))
    rng = os.environ.get("REF_RANGE", "")
    if rng:
        a, b = rng.split(":")
        videos = videos[int(a):int(b)]
    manifest = []
    for path in videos:
        slug = path.stem[:60]
        try:
            meta = probe(path)
        except Exception as exc:  # pragma: no cover
            print(f"!! probe failed {path.name}: {exc}")
            continue
        print(f"\n== {path.name}")
        print(f"   {meta['w']}x{meta['h']} {meta['fps']}fps {meta['dur']:.1f}s "
              f"{meta['mbps']}Mbps audio={meta['audio']}")
        vdir = out / slug
        vdir.mkdir(parents=True, exist_ok=True)
        for i in range(12):
            t = ((i + 0.5) / 12) * meta["dur"]
            subprocess.run([
                "ffmpeg", "-nostdin", "-v", "error", "-y", "-ss", f"{t:.3f}", "-i", str(path),
                "-frames:v", "1", "-vf", "scale=480:-2", "-q:v", "3", str(vdir / f"{i:02d}.jpg"),
            ], check=False)
        sheet = (out / f"{slug}__sheet.jpg").resolve()
        subprocess.run([
            "ffmpeg", "-nostdin", "-v", "error", "-y", "-framerate", "1", "-i", "%02d.jpg",
            "-vf", "scale=480:-2,tile=4x3", "-frames:v", "1", "-update", "1", "-q:v", "3", str(sheet),
        ], cwd=vdir, check=False)
        cols, pic = picture_frames(path)
        runs = []
        for i in range(len(cols)):
            hexv = "#" + "".join(f"{v:02x}" for v in cols[i])
            if runs and runs[-1]["hex"] == hexv:
                runs[-1]["end_s"] = round((i + 1) / FPS_PROBE, 2)
            else:
                runs.append({"hex": hexv, "start_s": round(i / FPS_PROBE, 2),
                             "end_s": round((i + 1) / FPS_PROBE, 2)})
        entry = {
            "file": path.name, "slug": slug, **meta,
            "sheet": str(sheet),
            "cut_count": None, "cuts_s": None,
            "colour_runs": [r for r in runs if r["end_s"] - r["start_s"] > 0.4][:14],
            "activity": activity_rate_from(pic),
            "audio_profile": audio_profile(path),
            "loudness": loudness(path) if os.environ.get("REF_LOUDNESS") == "1" else {"skipped": True},
        }
        if os.environ.get("REF_SCENE") == "1":
            try:
                cuts = scene_cuts(path, meta["dur"], meta["fps"])
                entry["cut_source"] = "ffmpeg scene detection"
            except Exception as exc:
                entry["cut_error"] = str(exc)
                cuts = []
        else:
            cuts = cut_candidates_from(pic)
            entry["cut_source"] = "frame-delta estimate (1/5 s resolution)"
        entry["cut_count"] = len(cuts)
        entry["cuts_s"] = cuts[:40]
        entry["cuts_per_10s"] = round(len(cuts) / meta["dur"] * 10, 2)
        manifest.append(entry)
        print(f"   cuts={entry['cut_count']} ({entry.get('cuts_per_10s')}/10s)  "
              f"activity_median={entry['activity'].get('activity_pct_median')}%  "
              f"bpm={entry['audio_profile'].get('tempo_bpm_estimate')}  "
              f"LUFS={entry['loudness'].get('integrated_lufs', 'n/a')}  "
              f"peak={entry['loudness'].get('true_peak_dbtp', 'n/a')}")
        print("   colour runs: " + "  ".join(f"{r['hex']} {r['start_s']}-{r['end_s']}s" for r in entry["colour_runs"][:8]))
    mpath = out / "manifest.json"
    merged = []
    if mpath.is_file():
        merged = json.loads(mpath.read_text())
    seen = {e["slug"] for e in manifest}
    merged = [e for e in merged if e["slug"] not in seen] + manifest
    mpath.write_text(json.dumps(merged, indent=2) + "\n")
    print(f"\nmanifest -> {out / 'manifest.json'}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
