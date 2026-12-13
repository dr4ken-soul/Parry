#!/usr/bin/env python3
"""Render only the original Parry sound-effects atoms; no background loop is created."""
from score import AUDIO, impact, tick, write_wav


def main() -> None:
    write_wav(AUDIO / "sfx" / "tick.wav", tick(0.30, 0.05, 4200, seed=3))
    write_wav(AUDIO / "sfx" / "impact.wav", impact(0.62))
    write_wav(AUDIO / "sfx" / "type.wav", tick(0.18, 0.022, 5200, seed=5))
    print("sfx: tick.wav, impact.wav, type.wav (original synthesis, CC0-1.0)")


if __name__ == "__main__":
    main()
