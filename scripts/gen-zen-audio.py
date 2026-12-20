"""
Generate a seamless, loopable Zen ambient soundscape (`public/audio/zen-ambience.mp3`).

Sound design (all synthesised, no external downloads):
  * A continuous low "singing bowl" drone (110 Hz + inharmonic partials) with a
    slow breathing tremolo.
  * Periodic soft bowl strikes with exponential decay, like a 引磬 / 铜钵.
  * A very quiet filtered-air "wind" bed.
  * A proper crossfade at the loop seam so the 60 s loop has no click or gap.

Requires numpy (installed) and ffmpeg (on PATH).
"""

from __future__ import annotations

import subprocess
from pathlib import Path

import numpy as np

SAMPLE_RATE = 44100
DURATION_SECONDS = 60
FADE_SECONDS = 2
OUTPUT = Path("public/audio/zen-ambience.mp3")


def bowl_tone(base_hz: float, partials: tuple[float, ...], t: np.ndarray) -> np.ndarray:
    """Sum inharmonic partials of a singing bowl at `base_hz`."""
    tone = np.zeros_like(t)
    for index, multiplier in enumerate(partials, start=1):
        amplitude = 1.0 / (index**1.35)
        tone += amplitude * np.sin(2 * np.pi * base_hz * multiplier * t)
    return tone


def build_signal(total_samples: int) -> np.ndarray:
    """Build the full (loop + crossfade-tail) mono signal in [-1, 1]."""
    t = np.arange(total_samples, dtype=np.float64) / SAMPLE_RATE

    # --- Breathing drone: frequencies chosen to complete whole cycles in 60 s.
    drone = (
        0.55 * bowl_tone(110.0, (1.0, 2.01, 2.74, 5.41, 8.93), t)
        + 0.28 * bowl_tone(220.0, (1.0, 2.74), t)
    )
    breath = 0.75 + 0.25 * np.sin(2 * np.pi * 0.1 * t)  # 6 cycles / 60 s
    drone *= breath
    drone *= 0.052

    # --- Periodic bowl strikes, each decaying fully before the next.
    strikes = np.zeros_like(t)
    for start_second in (5, 15, 25, 35, 45, 55):
        start = start_second * SAMPLE_RATE
        if start >= total_samples:
            continue
        length = min(9 * SAMPLE_RATE, total_samples - start)
        local_t = np.arange(length, dtype=np.float64) / SAMPLE_RATE
        envelope = np.exp(-local_t / 1.9)
        attack = np.minimum(1.0, local_t / 0.02)  # 20 ms soft attack, no click
        hit = bowl_tone(261.63, (1.0, 2.74, 5.41), local_t)
        strikes[start : start + length] += 0.11 * envelope * attack * hit

    # --- Airy wind bed: low-pass filtered noise with a slow swell.
    rng = np.random.default_rng(20261126)
    noise = rng.standard_normal(total_samples)
    # One-pole low-pass (~180 Hz at 44.1 kHz).
    alpha = 0.025
    filtered = np.empty_like(noise)
    previous = 0.0
    for index, sample in enumerate(noise):
        previous = previous + alpha * (sample - previous)
        filtered[index] = previous
    wind_swell = 0.6 + 0.4 * np.sin(2 * np.pi * (1.0 / 30.0) * t)  # 2 cycles / 60 s
    wind = 0.09 * filtered * wind_swell

    return drone + strikes + wind


def seamless_loop(signal: np.ndarray, loop_samples: int, fade_samples: int) -> np.ndarray:
    """Crossfade the tail beyond `loop_samples` into the head for a clean loop."""
    loop = signal[:loop_samples].copy()
    tail = signal[loop_samples : loop_samples + fade_samples].copy()
    window = np.linspace(0.0, 1.0, fade_samples)
    loop[:fade_samples] = tail * (1.0 - window) + loop[:fade_samples] * window
    return loop


def main() -> None:
    loop_samples = DURATION_SECONDS * SAMPLE_RATE
    fade_samples = FADE_SECONDS * SAMPLE_RATE
    total_samples = loop_samples + fade_samples

    signal = build_signal(total_samples)
    loop = seamless_loop(signal, loop_samples, fade_samples)

    peak = float(np.max(np.abs(loop)))
    if peak > 0:
        loop = loop * (0.72 / peak)  # normalise to -2.8 dBFS, leave headroom

    OUTPUT.parent.mkdir(parents=True, exist_ok=True)
    pcm16 = (loop * 32767).astype("<i2")
    wav_path = OUTPUT.with_suffix(".wav")
    import wave

    with wave.open(str(wav_path), "wb") as writer:
        writer.setnchannels(1)
        writer.setsampwidth(2)
        writer.setframerate(SAMPLE_RATE)
        writer.writeframes(pcm16.tobytes())

    OUTPUT.parent.mkdir(parents=True, exist_ok=True)
    result = subprocess.run(
        [
            "ffmpeg",
            "-y",
            "-loglevel",
            "error",
            "-i",
            str(wav_path),
            "-codec:a",
            "libmp3lame",
            "-b:a",
            "128k",
            "-ar",
            "44100",
            str(OUTPUT),
        ],
        check=False,
        capture_output=True,
        text=True,
    )
    if result.returncode != 0:
        raise RuntimeError(f"ffmpeg failed: {result.stderr}")
    wav_path.unlink(missing_ok=True)
    print(f"OK  {OUTPUT}  ({OUTPUT.stat().st_size} bytes)")


if __name__ == "__main__":
    main()
