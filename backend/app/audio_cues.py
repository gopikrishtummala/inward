from __future__ import annotations

import io
import re
import wave
from typing import Optional

import numpy as np

from .schemas import VocalCues

EMOTION_PATTERNS: list[tuple[str, re.Pattern[str]]] = [
    ("Anxious", re.compile(r"\b(anxious|anxiety|worried|nervous|panic|uneasy|tense)\b", re.I)),
    ("Angry", re.compile(r"\b(angry|anger|mad|furious|rage)\b", re.I)),
    ("Irritated", re.compile(r"\b(irritated|annoyed|frustrated|impatient)\b", re.I)),
    ("Defensive", re.compile(r"\b(defensive|attacked|criticized|blamed|judged)\b", re.I)),
    ("Dismissed", re.compile(r"\b(dismissed|ignored|overlooked|unheard|invisible)\b", re.I)),
    ("Unappreciated", re.compile(r"\b(unappreciated|taken for granted|unvalued)\b", re.I)),
    ("Inadequate", re.compile(r"\b(inadequate|not good enough|failing|failure|incompetent)\b", re.I)),
    ("Ashamed", re.compile(r"\b(ashamed|shame|embarrassed|humiliated|terrible person)\b", re.I)),
    ("Guilty", re.compile(r"\b(guilty|guilt|regret|my fault|should have)\b", re.I)),
    ("Sad", re.compile(r"\b(sad|hurt|heartbroken|heavy|down|crying)\b", re.I)),
    ("Lonely", re.compile(r"\b(lonely|alone|isolated|disconnected|unwanted)\b", re.I)),
    ("Overwhelmed", re.compile(r"\b(overwhelmed|too much|drowning|exhausted|burned out)\b", re.I)),
    ("Restless", re.compile(r"\b(restless|bored|scrolling|distracted)\b", re.I)),
    ("Numb", re.compile(r"\b(numb|shut down|blank|empty|checked out)\b", re.I)),
]


def extract_emotions(text: str) -> list[str]:
    found: list[str] = []
    for label, pattern in EMOTION_PATTERNS:
        if pattern.search(text) and label not in found:
            found.append(label)
    return found


def extract_linguistic_cues(transcript: str) -> list[str]:
    cues: list[str] = []
    if re.search(r"\b(always|never|everyone|nobody|every time)\b", transcript, re.I):
        cues.append("Absolute framing (always/never)")
    if re.search(r"\b(something wrong with me|terrible person|i'm a failure|hate myself)\b", transcript, re.I):
        cues.append("Self-directed shame language")
    elif re.search(r"\b(my fault|should have|guilty|regret)\b", transcript, re.I):
        cues.append("Guilt / responsibility language")
    if re.search(r"\b(i just|whatever|doesn't matter|fine)\b", transcript, re.I):
        cues.append("Minimizing / brushing off")
    if re.search(r"\b(um+|uh+|like,|you know)\b", transcript, re.I):
        cues.append("Verbal fillers / searching for words")
    return cues


def _read_wav_pcm(audio_bytes: bytes) -> tuple[np.ndarray, int]:
    with wave.open(io.BytesIO(audio_bytes), "rb") as wf:
        channels = wf.getnchannels()
        sample_width = wf.getsampwidth()
        sample_rate = wf.getframerate()
        n_frames = wf.getnframes()
        raw = wf.readframes(n_frames)

    if sample_width == 2:
        samples = np.frombuffer(raw, dtype=np.int16).astype(np.float32) / 32768.0
    elif sample_width == 4:
        samples = np.frombuffer(raw, dtype=np.int32).astype(np.float32) / 2147483648.0
    elif sample_width == 1:
        samples = (np.frombuffer(raw, dtype=np.uint8).astype(np.float32) - 128.0) / 128.0
    else:
        raise ValueError(f"Unsupported WAV sample width: {sample_width}")

    if channels > 1:
        samples = samples.reshape(-1, channels).mean(axis=1)

    return samples, sample_rate


def _estimate_pitch_autocorr(
    samples: np.ndarray, sample_rate: int, frame_len: int, hop_len: int, voiced_mask: np.ndarray
) -> list[float]:
    min_lag = max(1, int(sample_rate / 320))  # ~320 Hz upper bound
    max_lag = max(min_lag + 1, int(sample_rate / 75))  # ~75 Hz lower bound
    pitches: list[float] = []

    for idx in range(len(voiced_mask)):
        if not voiced_mask[idx]:
            continue
        start = idx * hop_len
        frame = samples[start : start + frame_len]
        if len(frame) < max_lag + 2:
            continue
        frame = frame - np.mean(frame)
        energy = float(np.dot(frame, frame))
        if energy < 1e-6:
            continue
        corr = np.correlate(frame, frame, mode="full")[len(frame) - 1 :]
        search = corr[min_lag : min(max_lag, len(corr))]
        if len(search) == 0:
            continue
        peak_idx = int(np.argmax(search))
        peak_val = float(search[peak_idx]) / energy
        if peak_val >= 0.42:
            lag = min_lag + peak_idx
            pitches.append(sample_rate / lag)

    return pitches


def analyze_wav_cues(audio_bytes: bytes, transcript: str = "") -> VocalCues:
    samples, sample_rate = _read_wav_pcm(audio_bytes)
    duration = float(len(samples)) / float(sample_rate) if sample_rate > 0 else 0.0

    frame_len = max(1, int(sample_rate * 0.03))  # 30ms frames
    hop_len = max(1, int(sample_rate * 0.015))   # 15ms hop
    n_frames = max(1, 1 + max(0, len(samples) - frame_len) // hop_len)

    rms_values = np.zeros(n_frames, dtype=np.float32)
    for i in range(n_frames):
        start = i * hop_len
        chunk = samples[start : start + frame_len]
        if len(chunk) > 0:
            rms_values[i] = float(np.sqrt(np.mean(chunk * chunk)))

    peak_rms = float(np.max(rms_values)) if len(rms_values) else 0.0
    silence_thresh = max(0.012, peak_rms * 0.14)
    voiced_mask = rms_values >= silence_thresh
    active_ratio = float(np.mean(voiced_mask)) if len(voiced_mask) else 0.0

    # Measure internal hesitation pauses (> 0.65s of silence between voiced segments)
    long_pauses: list[float] = []
    voiced_indices = np.where(voiced_mask)[0]
    if len(voiced_indices) > 1:
        first_v, last_v = int(voiced_indices[0]), int(voiced_indices[-1])
        run_len = 0
        for idx in range(first_v, last_v + 1):
            if not voiced_mask[idx]:
                run_len += 1
            else:
                if run_len > 0:
                    pause_sec = run_len * (hop_len / sample_rate)
                    if pause_sec >= 0.65:
                        long_pauses.append(pause_sec)
                    run_len = 0

    longest_pause = round(max(long_pauses), 2) if long_pauses else 0.0

    # Speaking rate (WPM) using active speaking window
    words = [w for w in re.split(r"\s+", transcript.strip()) if w]
    active_seconds = max(0.5, duration * max(active_ratio, 0.25))
    wpm: Optional[int] = None
    pace_label = "Steady"
    if len(words) >= 4 and duration >= 1.5:
        wpm = int(round((len(words) / active_seconds) * 60))
        if wpm >= 165:
            pace_label = "Brisk / hurried"
        elif wpm <= 105:
            pace_label = "Unrushed / measured"
        else:
            pace_label = "Steady"

    # Energy level & dynamics on voiced frames
    voiced_rms = rms_values[voiced_mask] if np.any(voiced_mask) else rms_values
    mean_rms = float(np.mean(voiced_rms)) if len(voiced_rms) else 0.0
    std_rms = float(np.std(voiced_rms)) if len(voiced_rms) else 0.0
    cv_rms = std_rms / (mean_rms + 1e-6)

    if mean_rms >= 0.11:
        energy_level = "Elevated / emphatic"
    elif mean_rms <= 0.032:
        energy_level = "Soft / subdued"
    else:
        energy_level = "Moderate"

    energy_variability = "Dynamic shifts" if cv_rms >= 0.52 else "Even / steady"

    # Pitch estimation
    pitches = _estimate_pitch_autocorr(samples, sample_rate, frame_len, hop_len, voiced_mask)
    pitch_median: Optional[float] = None
    pitch_variability = "Steady"
    if len(pitches) >= 5:
        arr = np.array(pitches, dtype=np.float32)
        pitch_median = round(float(np.median(arr)), 1)
        iqr = float(np.percentile(arr, 75) - np.percentile(arr, 25))
        rel_spread = iqr / (pitch_median + 1e-6)
        if rel_spread >= 0.22:
            pitch_variability = "Expressive / varied"
        elif rel_spread <= 0.08:
            pitch_variability = "Flat / restrained"
        else:
            pitch_variability = "Moderate variation"

    linguistic_cues = extract_linguistic_cues(transcript)

    chips: list[str] = []
    if wpm is not None:
        chips.append(f"{pace_label} ({wpm} wpm)")
    if len(long_pauses) > 0:
        chips.append(
            f"{len(long_pauses)} longer pause{'s' if len(long_pauses) > 1 else ''} ({longest_pause}s max)"
        )
    chips.append(f"{energy_level} energy")
    if pitch_median is not None:
        chips.append(f"{pitch_variability} pitch")
    for lc in linguistic_cues[:2]:
        chips.append(lc)

    # Gentle, non-diagnostic observation
    obs_parts: list[str] = []
    if pace_label == "Brisk / hurried":
        obs_parts.append("your pace sounded noticeably brisk")
    elif pace_label == "Unrushed / measured":
        obs_parts.append("your pace sounded slow and measured")
    if len(long_pauses) >= 2:
        obs_parts.append(f"there were {len(long_pauses)} longer pauses while speaking")
    if energy_level == "Soft / subdued":
        obs_parts.append("your vocal energy sounded quite soft")
    elif energy_level == "Elevated / emphatic":
        obs_parts.append("your vocal energy carried noticeable emphasis")
    if pitch_variability == "Flat / restrained":
        obs_parts.append("your intonation sounded relatively flat")

    if obs_parts:
        joined = ", and ".join(obs_parts[:2])
        gentle_observation = (
            f"Observable vocal cue: {joined}. Notice whether that matches how you felt inside "
            f"(e.g., urgency, hesitation, or heaviness), or if it was just everyday delivery."
        )
    else:
        gentle_observation = (
            "Your delivery sounded steady in pace and volume. Notice whether what you felt inside "
            "matched that calm surface or felt different underneath."
        )

    return VocalCues(
        duration_seconds=round(duration, 2),
        active_speech_ratio=round(active_ratio, 2),
        words_per_minute=wpm,
        pace_label=pace_label,
        long_pause_count=len(long_pauses),
        longest_pause_seconds=longest_pause,
        energy_level=energy_level,
        energy_variability=energy_variability,
        pitch_hz_median=pitch_median,
        pitch_variability=pitch_variability,
        linguistic_cues=linguistic_cues,
        summary_chips=chips,
        gentle_observation=gentle_observation,
    )
