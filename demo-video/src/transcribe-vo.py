#!/usr/bin/env python3
"""Transcribe and measure the raw narration; this is not a claim of human listening."""
from __future__ import annotations

import json
from pathlib import Path
import re
import subprocess

from faster_whisper import WhisperModel
import numpy as np

ROOT = Path(__file__).resolve().parents[1]
MODEL_CACHE = Path('/tmp/parry-whisper')
model = WhisperModel('tiny.en', device='cpu', compute_type='int8', download_root=str(MODEL_CACHE))
report = {}
for path in sorted((ROOT / 'audio' / 'vo').glob('S*.wav')):
    raw = subprocess.run([
        'ffmpeg', '-nostdin', '-v', 'error', '-i', str(path),
        '-f', 'f32le', '-ac', '1', '-ar', '16000', '-',
    ], check=True, capture_output=True).stdout
    audio = np.frombuffer(raw, dtype='<f4')
    segments, _ = model.transcribe(audio, language='en', beam_size=5)
    text = ' '.join(s.text.strip() for s in segments)
    silence = subprocess.run([
        'ffmpeg', '-nostdin', '-i', str(path), '-af',
        'silencedetect=noise=-28dB:d=0.10', '-f', 'null', '-',
    ], capture_output=True, text=True)
    starts = [float(x) for x in re.findall(r'silence_start: ([0-9.]+)', silence.stderr)]
    ends = [float(x) for x in re.findall(r'silence_end: ([0-9.]+)', silence.stderr)]
    report[path.stem] = {
        'file': str(path.relative_to(ROOT)),
        'duration_s': round(len(audio) / 16000, 3),
        'transcript': text,
        'silence_starts_s': starts,
        'silence_ends_s': ends,
        'peak': float(np.max(np.abs(audio))),
        'rms_db': round(float(20 * np.log10(np.sqrt(np.mean(audio ** 2)) + 1e-9)), 2),
    }
    print(path.stem, report[path.stem]['duration_s'], text)
(ROOT / 'audio' / 'transcription.json').write_text(json.dumps(report, indent=2) + '\n')
(ROOT / 'audio' / 'transcription.txt').write_text(
    '\n\n'.join(f"{k}: {v['transcript']}" for k, v in report.items()) + '\n')
