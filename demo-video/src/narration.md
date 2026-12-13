---
title: Parry — hackathon demo voice-over
speaker: en_GB-cori-high (Piper), single speaker throughout; public-domain LibriVox dataset
delivery: British English, measured technical register, natural Piper pacing (131–165 wpm by scene)
notes: >
  Numbers are spoken as words so the narration stays intelligible over the score.
  "Q N X" is spelled for the phonemiser. "dev control" is the spoken form of devctl.
  Piper phonemisation was verified directly: "Parry" produces /ˈaɹi/. Whisper may spell it "Perry".
---

## S1 — HOOK (00:00.000 → 00:08.000)

A robot controller sends three joint commands.
Parry reads each one before the actuator does.

## S2 — STAKES (00:08.000 → 00:22.000)

A robot arm will happily execute a command that should never have been sent.
One hundred microseconds is the design budget Parry holds itself to.

## S3 — WHAT IT IS (00:22.000 → 00:32.000)

Parry is a device class guard on the robot's own path.
It answers pass, limit, or veto, and it tells you why when it refuses.

## S4 — LIVE PROOF I: THE VETO (00:32.000 → 00:55.500)

Here is the real console, running the native guard through the local server bridge.
This is the host simulator, not Q N X.
I am asking for a collision.
The command is refused, the reason is given, and the evidence is on screen.

## S5 — LIVE PROOF II: LIMIT, THEN PASS (00:55.500 → 01:22.000)

A joint that would exceed its range is clamped, not refused.
On the device path, a safe command is forwarded byte for byte.

## S6 — ON THE TARGET (01:22.000 → 01:47.000)

These numbers were measured on Q N X eight, in Q E M U, with the Q N X clock.
Nine point eight microseconds at the median.
Seventeen point two at the ninety ninth percentile.
Exactly ten thousand samples.
The worst single sample was one point five three milliseconds.
We report that too.

## S7 — ARCHITECTURE AND SCOPE (01:47.000 → 02:14.000)

Under the hood it is a Q N X resource manager.
Attach, write, and the device control call, with the guard scheduled sporadically at priority sixty.
And to be clear about the limits.
Q N X O S eight does not provide adaptive partitioning.
So this is a priority scheduling result, measured on the target.
The hundred microsecond figure is a design budget, not a safety certification.

## S8 — VERDICT AND LOCKUP (02:14.000 → 02:34.000)

Parry.
A motion safety guard that runs on the device path, answers in microseconds, and reports the worst sample.
The code and the target evidence are in the repository.
Thank you.
