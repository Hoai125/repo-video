"""Mixer for long pieces (minutes of sound under narration), backed by numpy.

Mix keeps every sample in Python lists, which is fine for a 20-second piece but
runs to gigabytes for a ten-minute film. LongMix has the same put/put_stereo API
on float32 arrays and adds a vectorised pad. It does not master: a long cue sheet
renders a bed that a downstream script ducks under the voice and masters with it
(see scripts/dbp_mix.py). Cue sheets opt in with LONG = True.
"""

import math
import random
import struct
import wave

import numpy as np

from .synth import SR


class LongMix:
    def __init__(self, duration, seed=11):
        random.seed(seed)
        self.duration = duration
        self.n = int(SR * duration)
        self.left = np.zeros(self.n, dtype=np.float32)
        self.right = np.zeros(self.n, dtype=np.float32)
        self.count = 0

    def _span(self, t, m):
        i0 = int(t * SR)
        a = max(0, i0)
        b = min(self.n, i0 + m)
        return i0, a, b

    def put(self, t, samples, gain=1.0, pan=0.0):
        """Place mono samples at t seconds. pan: -1 left, 0 centre, +1 right (equal power)."""
        x = np.asarray(samples, dtype=np.float32)
        i0, a, b = self._span(t, len(x))
        if b <= a:
            return
        ang = (pan + 1) * math.pi / 4
        seg = x[a - i0 : b - i0]
        self.left[a:b] += seg * (gain * math.cos(ang))
        self.right[a:b] += seg * (gain * math.sin(ang))
        self.count += 1

    def put_stereo(self, t, left, right, gain=1.0):
        """Place a stereo pair at t seconds."""
        l = np.asarray(left, dtype=np.float32)
        r = np.asarray(right, dtype=np.float32)
        i0, a, b = self._span(t, len(l))
        if b <= a:
            return
        self.left[a:b] += l[a - i0 : b - i0] * gain
        self.right[a:b] += r[a - i0 : b - i0] * gain
        self.count += 1

    def pad(self, chords, volume_points, gain=0.05, detune=0.6, tremolo=0.23, xfade=1.5):
        """The synth.pad bed computed with numpy: chords = [(start_s, [freqs])], volume_points = [(t, v)].

        Same voice as synth.pad (detuned sines left/right, upper tones softer, slow
        tremolo); each chord crossfades into the next over `xfade` seconds.
        """
        tv = np.array([p[0] for p in volume_points])
        vv = np.array([p[1] for p in volume_points])
        for ci, (t0, freqs) in enumerate(chords):
            t1 = chords[ci + 1][0] if ci + 1 < len(chords) else self.duration
            a = int(t0 * SR)
            b = min(self.n, int((t1 + xfade) * SR))
            if b <= a:
                continue
            tt = np.arange(a, b, dtype=np.float64) / SR
            w = np.ones_like(tt)
            if ci > 0:
                w *= np.clip((tt - t0) / xfade, 0, 1)
            if ci + 1 < len(chords):
                w *= np.clip(1 - (tt - t1) / xfade, 0, 1)
            v = w * np.interp(tt, tv, vv) * (0.85 + 0.15 * np.sin(2 * math.pi * tremolo * tt))
            sl = np.zeros_like(tt)
            sr = np.zeros_like(tt)
            for j, f in enumerate(freqs):
                g = 1 / (1 + j * 0.5)
                sl += g * np.sin(2 * math.pi * (f - detune) * (tt - t0) + j)
                sr += g * np.sin(2 * math.pi * (f + detune) * (tt - t0) + j * 1.7)
            self.left[a:b] += (sl * v * gain).astype(np.float32)
            self.right[a:b] += (sr * v * gain).astype(np.float32)
            self.count += 1

    def write(self, path, peak=0.5):
        """Write a 16-bit stereo WAV scaled so the loudest sample sits at `peak` (unmastered)."""
        top = float(max(np.abs(self.left).max(), np.abs(self.right).max())) or 1.0
        k = peak / top
        inter = np.empty(self.n * 2, dtype=np.int16)
        inter[0::2] = np.clip(self.left * k * 32767, -32768, 32767).astype(np.int16)
        inter[1::2] = np.clip(self.right * k * 32767, -32768, 32767).astype(np.int16)
        with wave.open(path, "wb") as wf:
            wf.setnchannels(2)
            wf.setsampwidth(2)
            wf.setframerate(SR)
            wf.writeframes(inter.tobytes())
        return {"peak": peak, "scale": k}
