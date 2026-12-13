#!/usr/bin/env python3
"""Original score and sound design for the Parry demo film.

Everything here is written from scratch for this film and is released with the
project under CC0-1.0 (see CREDITS.md). No third-party sample is used.

Musical brief (Motion-Design-Studio SOUND.md):
  * 96 BPM, 4/4 - 2.5 s per bar, 60 bars for the 150 s film.
  * Key: D minor. Progression i - VI - III - VII (Dm - Bb - F - C), 2 bars each,
    resolving Dm - A - Dm at the close.
  * A recurring four-note motif (D5 F5 A5 C6) is Parry's "interception" motif:
    it states the idea in the hook, arrives in full for the live proof, and
    resolves in the end card.
  * Layers follow the film's argument: tick + sub (hook) -> pulse + pad (risk)
    -> bass + arpeggio (the device) -> motif + arp (the proof) -> thin for the
    measured evidence -> pad for the qualifications -> cadence and decay.
  * Nothing loops endlessly: the piece has a final chord and a real decay.

usage: python3 src/score.py
"""
from __future__ import annotations

import json
import math
import wave
from pathlib import Path

import numpy as np

ROOT = Path(__file__).resolve().parents[1]
AUDIO = ROOT / "audio"
(AUDIO / "sfx").mkdir(parents=True, exist_ok=True)

SR = 48000
BPM = 96.0
BEAT = 60.0 / BPM
BAR = BEAT * 4
DUR = 150.0
N = int(SR * DUR)

# ---------------------------------------------------------------- harmony
NOTE = {"C": 0, "C#": 1, "D": 2, "D#": 3, "E": 4, "F": 5, "F#": 6,
        "G": 7, "G#": 8, "A": 9, "A#": 10, "B": 11}


def hz(name: str) -> float:
    """'D3' -> frequency."""
    i = 2 if name[1] in "#b" else 1
    pitch = NOTE[name[:i].replace("b", "#")]
    octave = int(name[i:])
    midi = 12 * (octave + 1) + pitch
    return 440.0 * (2 ** ((midi - 69) / 12))


# Two bars each: i - VI - III - VII, then the cadence i - IV - i
PROG = [
    ("Dm", ["D3", "F3", "A3"]), ("Bb", ["Bb2", "D3", "F3"]),
    ("F", ["F2", "A2", "C3"]), ("C", ["C3", "E3", "G3"]),
]
CADENCE = [("Dm", ["D3", "F3", "A3"]), ("A", ["A2", "C#3", "E3"]), ("Dm", ["D3", "F3", "A3"])]


def chord_at_bar(bar: int):
    if bar >= 56:
        return CADENCE[min(2, (bar - 56) // 2)]
    return PROG[bar % 4]


# ---------------------------------------------------------------- synthesis
def env_adsr(n, a=0.005, d=0.08, s=0.6, r=0.2):
    t = np.arange(n) / SR
    out = np.zeros(n)
    na, nd, nr = int(a * SR), int(d * SR), int(r * SR)
    ns = max(0, n - na - nd - nr)
    i = 0
    if na:
        out[:na] = np.linspace(0, 1, na); i = na
    if nd:
        m = min(nd, n - i); out[i:i + m] = np.linspace(1, s, m); i += m
    if ns:
        m = min(ns, n - i); out[i:i + m] = s; i += m
    if nr:
        m = min(nr, n - i); out[i:i + m] = np.linspace(s, 0, m)
    return out


def osc(freq, n, kind="sine", phase=0.0):
    t = np.arange(n) / SR
    p = 2 * np.pi * freq * t + phase
    if kind == "sine":
        return np.sin(p)
    if kind == "tri":
        return 2 / np.pi * np.arcsin(np.sin(p))
    if kind == "saw":
        return 2 * ((freq * t + phase) % 1.0) - 1
    if kind == "square":
        return np.sign(np.sin(p))
    raise ValueError(kind)


def lowpass(x, cutoff):
    """One-pole low-pass, applied twice for a gentle 12 dB/octave slope."""
    a = math.exp(-2 * math.pi * cutoff / SR)
    y = np.empty_like(x)
    acc = 0.0
    for i in range(len(x)):
        acc = (1 - a) * x[i] + a * acc
        y[i] = acc
    y2 = np.empty_like(y)
    acc = 0.0
    for i in range(len(y)):
        acc = (1 - a) * y[i] + a * acc
        y2[i] = acc
    return y2


def place(buf, signal, start):
    i = int(start * SR)
    if i >= len(buf):
        return
    m = min(len(signal), len(buf) - i)
    buf[i:i + m] += signal[:m]


def pluck(freq, dur, amp=0.2, kind="tri", cutoff=2600, attack=0.004):
    n = int(dur * SR)
    e = env_adsr(n, a=attack, d=dur * 0.35, s=0.45, r=dur * 0.5)
    sig = osc(freq, n, kind) * e
    sig = lowpass(sig, cutoff)
    return sig * amp


def bass_note(freq, dur, amp=0.32):
    n = int(dur * SR)
    e = env_adsr(n, a=0.006, d=0.18, s=0.55, r=0.25)
    sig = (osc(freq, n, "sine") * 0.8 + osc(freq * 2, n, "sine") * 0.12) * e
    return lowpass(sig, 320) * amp


def tick(amp=0.09, dur=0.05, cutoff=4200, seed=0):
    """A dry machine tick: filtered noise transient plus a short ping."""
    n = int(dur * SR)
    rng = np.random.default_rng(seed)
    noise = rng.normal(0, 1, n) * np.exp(-np.linspace(0, 14, n))
    body = lowpass(noise, cutoff)
    ping = osc(2100, n, "sine") * np.exp(-np.linspace(0, 40, n)) * 0.25
    return (body + ping) * amp


def impact(amp=0.5):
    """The verdict hit: a low body with a noise transient."""
    n = int(0.45 * SR)
    e = np.exp(-np.linspace(0, 9, n))
    body = osc(74, n, "sine") * e
    body += osc(112, n, "sine") * e * 0.4
    rng = np.random.default_rng(7)
    tr = rng.normal(0, 1, n) * np.exp(-np.linspace(0, 60, n)) * 0.35
    return lowpass(body + tr, 900) * amp


def build_score() -> np.ndarray:
    buf = np.zeros(N)
    motif = [hz("D5"), hz("F5"), hz("A5"), hz("C6")]
    rng = np.random.default_rng(11)

    for bar in range(60):
        t0 = bar * BAR
        if t0 >= DUR:
            break
        name, tones = chord_at_bar(bar)
        root = hz(tones[0])
        fifth = hz(tones[2]) if len(tones) > 2 else root * 1.5
        last_bar = bar >= 58

        # --- sub bass: enters at bar 4, drops out for the thin evidence section
        if 4 <= bar < 32 or 42 <= bar:
            if last_bar:
                amp = 0.30 * (1 - (bar - 58) / 2.2)
            else:
                amp = 0.30
            place(buf, bass_note(root, BAR * 0.92, amp), t0)
            if bar % 4 == 2:
                place(buf, bass_note(root * 0.5, BEAT * 1.6, amp * 0.7), t0 + BEAT * 2)

        # --- machine pulse: a heartbeat on 1 and 3
        if 2 <= bar < 32 or 42 <= bar:
            amp = 0.085 * (0.55 if 32 <= bar < 42 else 1.0)
            if last_bar:
                amp *= max(0.0, 1 - (bar - 58) / 2.2)
            place(buf, tick(amp, 0.05, 4200, seed=bar), t0)
            place(buf, tick(amp * 0.7, 0.045, 3400, seed=bar + 100), t0 + BEAT * 2)

        # --- arpeggio: 16th-note plucks through the chord
        if 8 <= bar < 32 or 42 <= bar:
            for step in range(8):
                if step % 2 == 1:
                    continue
                idx = (step // 2) % len(tones)
                f = hz(tones[idx]) * 2
                amp = 0.085 * (1.0 if bar < 32 else 0.7)
                if last_bar:
                    amp *= max(0.0, 1 - (bar - 58) / 2.2)
                place(buf, pluck(f, BEAT * 0.55, amp, "tri", 3000), t0 + step * BEAT / 2)

        # --- pad: a slow triangle cluster from bar 8
        if 8 <= bar < 60:
            amp = 0.030 if bar < 42 else 0.045
            if last_bar:
                amp *= max(0.0, 1 - (bar - 58) / 2.2)
            for f in (root, fifth):
                place(buf, pluck(f * 2, BAR * 1.02, amp, "tri", 1400, attack=0.35), t0)

        # --- the interception motif: the film's theme
        #     hook (bar 0, stated quietly), proof (bar 16, full), close (bar 52, resolved)
        if bar == 0 or 16 <= bar < 32 or 52 <= bar < 56:
            if bar == 0:
                amp, spacing = 0.055, BEAT * 1.0
            elif bar < 32:
                amp, spacing = 0.115, BEAT * 0.5
            else:
                amp, spacing = 0.095, BEAT * 0.75
            for i, f in enumerate(motif):
                place(buf, pluck(f, BEAT * 1.1, amp, "tri", 3600), t0 + i * spacing)
            if bar >= 16 and bar < 32:
                # the motif answers itself a third below, then is caught
                for i, f in enumerate(motif[:3]):
                    place(buf, pluck(f * 0.5, BEAT * 0.8, amp * 0.55, "sine", 1200),
                          t0 + BEAT * 2.5 + i * spacing)

        # --- the gate closes on the veto moment (bar 20 = the live veto in the film)
        if bar == 20:
            place(buf, impact(0.30), t0 + BEAT * 2.0)

    # a final cadence chord that rings out
    place(buf, pluck(hz("D3"), 3.4, 0.16, "tri", 1500, attack=0.02), 148.0)
    place(buf, pluck(hz("A3"), 3.2, 0.10, "tri", 1800, attack=0.03), 148.2)
    place(buf, pluck(hz("D5"), 3.0, 0.09, "tri", 2600, attack=0.04), 148.4)
    place(buf, bass_note(hz("D2"), 3.0, 0.22), 148.0)

    # gentle high-pass so the bed never muddies the narration
    hp = buf - lowpass(buf, 42)
    # soft-clip guard
    return np.tanh(hp * 1.05) * 0.94


def write_wav(path: Path, data: np.ndarray, sr: int = SR):
    pcm = np.clip(data, -1.0, 1.0)
    pcm16 = (pcm * 32767).astype("<i2")
    with wave.open(str(path), "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(sr)
        w.writeframes(pcm16.tobytes())


def main() -> int:
    score = build_score()
    # stereo: keep the mono image centred with a 12 ms Haas offset on a quiet copy
    delay = int(0.012 * SR)
    left = score
    right = np.concatenate([np.zeros(delay), score[:-delay]]) * 0.92
    stereo = np.stack([left, right], axis=1)
    write_wav(AUDIO / "music.wav", stereo)
    peak = float(np.max(np.abs(stereo)))
    print(f"music.wav  {DUR:.1f}s  {BPM:.0f} BPM  peak {peak:.3f}  "
          f"rms {np.sqrt(np.mean(stereo**2)):.4f}")

    write_wav(AUDIO / "sfx" / "tick.wav", tick(0.30, 0.05, 4200, seed=3))
    write_wav(AUDIO / "sfx" / "impact.wav", impact(0.62))
    write_wav(AUDIO / "sfx" / "type.wav", tick(0.18, 0.022, 5200, seed=5))
    print("sfx: tick.wav, impact.wav, type.wav")

    # beat map for the assembly (bar/beat -> seconds)
    beats = {"bpm": BPM, "bar_s": BAR, "beat_s": BEAT,
             "bars": [{"bar": b, "start_s": round(b * BAR, 3),
                       "chord": chord_at_bar(b)[0]} for b in range(60)]}
    (AUDIO / "score-beats.json").write_text(json.dumps(beats, indent=2) + "\n")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
