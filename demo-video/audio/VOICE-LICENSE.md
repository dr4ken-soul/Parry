# Voice-over model and licence

## Selected voice

- **Model:** `en_GB-cori-high.onnx` / `en_GB-cori-high.onnx.json`
- **Engine:** Piper TTS 1.9.1
- **Language / speaker:** English (Great Britain), one speaker
- **Dataset:** LibriVox public-domain recordings, per the Piper voice model card.
- **Model card:** <https://huggingface.co/rhasspy/piper-voices/raw/main/en/en_GB/cori/high/MODEL_CARD>
- **Model source:** <https://huggingface.co/rhasspy/piper-voices/resolve/main/en/en_GB/cori/high/en_GB-cori-high.onnx>
- **Local copy retained:** `audio/voices/en_GB-cori-high.onnx` and its JSON config.

## Rejected voice

- **Model:** `en_GB-alan-medium.onnx`
- **Reason:** the Piper model card marks its dataset as all-rights-reserved and
  **not licensed for commercial use**. It was removed from the deliverable set. One
  raw take from that voice remains only as a rejected draft under
  `audio/vo/rejected/` for traceability and is not part of the final film.

## Verification

- Raw takes are in `audio/vo/S1.wav` … `S8.wav`.
- Processed narration is in `audio/processed/S1.wav` … `S8.wav`.
- Local faster-whisper transcripts are in `audio/transcripts.json`.
- The final S7 take was regenerated after the first transcription exposed
  “devctl” being spoken as “div control”; the final script uses
  “the device control call” and the transcript confirms the correction.
- One earlier take from the final voice that used the older wording is retained at
  `audio/vo/rejected/S7-devctl-div-control.wav`.
