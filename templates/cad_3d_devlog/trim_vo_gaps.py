"""Trim dead silence gaps in a VO WAV WITHOUT `atempo` distortion and shift word timestamps 1:1.

Keeps natural voice speed/pitch intact while fitting Reels/Shorts safely under 59.0s.

Usage:
  python -B trim_vo_gaps.py --wav vo_raw.wav --words vo_words_raw.json \
      --out-wav vo_tight.wav --out-words vo_words_tight.json \
      --min-gap 0.30 --keep-gap 0.16
"""
from __future__ import annotations

import argparse
import json
from pathlib import Path
import wave
import numpy as np


def read_wav_mono_i16(path: Path) -> tuple[int, np.ndarray]:
    with wave.open(str(path), "rb") as wf:
        assert wf.getnchannels() == 1 and wf.getsampwidth() == 2, "Expected 16-bit mono WAV"
        sr = wf.getframerate()
        data = np.frombuffer(wf.readframes(wf.getnframes()), dtype=np.int16).astype(np.float32)
    return sr, data


def write_wav_mono_i16(path: Path, sr: int, data: np.ndarray) -> None:
    clipped = np.clip(np.round(data), -32768, 32767).astype(np.int16)
    with wave.open(str(path), "wb") as wf:
        wf.setnchannels(1)
        wf.setsampwidth(2)
        wf.setframerate(sr)
        wf.writeframes(clipped.tobytes())


def trim_gaps(
    samples: np.ndarray,
    sr: int,
    words: list[dict],
    min_gap: float = 0.30,
    keep_gap: float = 0.16,
    fade_ms: float = 15.0,
) -> tuple[np.ndarray, list[dict]]:
    """Collapse inter-word pauses longer than `min_gap` down to `keep_gap` with cosine crossfades."""
    if not words:
        return samples, []
    cuts: list[tuple[int, int]] = []
    for a, b in zip(words, words[1:]):
        gap = b["start"] - a["end"]
        if gap > min_gap:
            drop = gap - keep_gap
            mid = 0.5 * (a["end"] + b["start"])
            c0 = max(0, int(round((mid - drop / 2) * sr)))
            c1 = min(len(samples), int(round((mid + drop / 2) * sr)))
            if c1 > c0:
                cuts.append((c0, c1))

    fade_n = max(1, int(round(fade_ms * sr / 1000.0)))
    chunks: list[np.ndarray] = []
    pos = 0
    for c0, c1 in cuts:
        seg = samples[pos:c0].copy()
        if len(seg) > fade_n:
            seg[-fade_n:] *= 0.5 * (1.0 + np.cos(np.linspace(0, np.pi, fade_n)))
        chunks.append(seg)
        pos = c1
    tail = samples[pos:].copy()
    if chunks and len(tail) > fade_n:
        tail[:fade_n] *= 0.5 * (1.0 - np.cos(np.linspace(0, np.pi, fade_n)))
    chunks.append(tail)
    out = np.concatenate(chunks) if chunks else samples

    def shift(t: float) -> float:
        removed = 0
        ts = t * sr
        for c0, c1 in cuts:
            if ts >= c1:
                removed += c1 - c0
            elif ts > c0:
                removed += ts - c0
        return round((ts - removed) / sr, 3)

    shifted = [{**w, "start": shift(w["start"]), "end": shift(w["end"])} for w in words]
    return out, shifted


def main() -> None:
    p = argparse.ArgumentParser(description="Silence-gap trimmer without atempo")
    p.add_argument("--wav", required=True)
    p.add_argument("--words", required=True, help="JSON list of {word, start, end} from faster-whisper")
    p.add_argument("--out-wav", required=True)
    p.add_argument("--out-words", required=True)
    p.add_argument("--min-gap", type=float, default=0.30)
    p.add_argument("--keep-gap", type=float, default=0.16)
    args = p.parse_args()

    sr, samples = read_wav_mono_i16(Path(args.wav))
    words = json.loads(Path(args.words).read_text(encoding="utf-8"))
    tight, shifted = trim_gaps(samples, sr, words, args.min_gap, args.keep_gap)
    write_wav_mono_i16(Path(args.out_wav), sr, tight)
    Path(args.out_words).write_text(json.dumps(shifted, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"TRIM_OK: {len(samples)/sr:.2f}s -> {len(tight)/sr:.2f}s (saved {(len(samples)-len(tight))/sr:.2f}s, {len(shifted)} words)")


if __name__ == "__main__":
    main()
