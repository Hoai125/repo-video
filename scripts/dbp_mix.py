"""Mix the Điện Biên Phủ narration with its sound bed and master the soundtrack.

usage: python3 scripts/dbp_mix.py [--vo public/dbp/vo.wav] [--bed public/dbp/bed.wav] [--out public/dbp/final.wav]

The bed (rendered by `python3 -m sfx sfx/cues/dbp.py`) is ducked under the voice
by a smoothed side-chain, the sum gets a gentle compressor and a look-ahead peak
limiter, and the gain is set so the file measures -14 LUFS integrated with true
peak at most -1.5 dBTP (BS.1770, as ffmpeg's ebur128 measures it).
"""

import argparse
import json
import os
import re
import subprocess

import numpy as np
import soundfile as sf
from scipy.ndimage import maximum_filter1d
from scipy.signal import lfilter

TARGET = -14.0
CEILING_DB = -1.5


def smooth(env, sr, attack, release):
    """One-pole attack/release follower on a control signal (sampled at sr)."""
    a_up = np.exp(-1.0 / (attack * sr))
    a_dn = np.exp(-1.0 / (release * sr))
    out = np.empty_like(env)
    y = 0.0
    for i, x in enumerate(env):
        a = a_up if x > y else a_dn
        y = a * y + (1 - a) * x
        out[i] = y
    return out


def control(x, sr, rate=200):
    """Downsample |x|^2 to a control rate (frames of 1/rate s), returned in dB."""
    hop = sr // rate
    n = len(x) // hop
    p = (x[: n * hop] ** 2).reshape(n, hop).mean(axis=1)
    return 10 * np.log10(p + 1e-12), hop


def ebur128(path):
    """Integrated loudness and true peak of a file, measured by ffmpeg."""
    r = subprocess.run(
        ["ffmpeg", "-nostats", "-i", path, "-af", "ebur128=peak=true", "-f", "null", "-"],
        capture_output=True, text=True,
    )
    tail = r.stderr[r.stderr.rfind("Summary:") :]
    lufs = float(re.search(r"I:\s+(-?[\d.]+) LUFS", tail).group(1))
    tp = float(re.search(r"Peak:\s+(-?[\d.]+) dBFS", tail).group(1))
    return lufs, tp


def limit(x, sr, ceiling, lookahead=0.004, release=0.08):
    """Look-ahead brick-wall limiter on a stereo signal (n, 2)."""
    peak = np.abs(x).max(axis=1)
    la = max(1, int(lookahead * sr))
    need = np.minimum(1.0, ceiling / np.maximum(maximum_filter1d(peak, size=2 * la + 1), 1e-9))
    # fast attack is already covered by the look-ahead window; release smoothly
    a = np.exp(-1.0 / (release * sr))
    g = lfilter([1 - a], [1, -a], need - 1.0) + 1.0
    g = np.minimum(g, need)
    return x * g[:, None]


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--vo", default="public/dbp/vo.wav")
    ap.add_argument("--bed", default="public/dbp/bed.wav")
    ap.add_argument("--out", default="public/dbp/final.wav")
    ap.add_argument("--depth", type=float, default=0.62, help="how far the bed drops under speech (0..1)")
    args = ap.parse_args()

    vo, sr = sf.read(args.vo, dtype="float64")
    bed, sr2 = sf.read(args.bed, dtype="float64")
    assert sr == sr2 == 48000, (sr, sr2)
    if vo.ndim > 1:
        vo = vo.mean(axis=1)
    n = max(len(vo), len(bed))
    vo = np.pad(vo, (0, n - len(vo)))
    bed = np.pad(bed, ((0, n - len(bed)), (0, 0)))

    # side-chain: speech present when the voice is above about -45 dBFS
    db, hop = control(vo, sr)
    active = np.clip((db + 48.0) / 12.0, 0.0, 1.0)
    env = smooth(active, sr / hop, attack=0.06, release=0.45)
    duck = 1.0 - args.depth * env
    duck = np.interp(np.arange(n), np.arange(len(duck)) * hop + hop / 2, duck)

    mix = vo[:, None] * np.array([[1.0, 1.0]]) + bed * duck[:, None]

    # gentle bus compression: 2:1 above -20 dB, slow enough not to pump the voice
    cdb, chop = control(mix.mean(axis=1), sr)
    over = np.maximum(0.0, cdb + 20.0)
    gr = smooth(over * 0.5, sr / chop, attack=0.01, release=0.25)
    gain = 10 ** (-np.interp(np.arange(n), np.arange(len(gr)) * chop + chop / 2, gr) / 20)
    mix = mix * gain[:, None]

    tmp = args.out.replace(".wav", ".pre.wav")
    sf.write(tmp, mix.astype(np.float32), sr, subtype="FLOAT")
    lufs, _ = ebur128(tmp)
    mix *= 10 ** ((TARGET - lufs) / 20)
    ceiling = 10 ** (CEILING_DB / 20)
    for _ in range(3):
        mix = limit(mix, sr, ceiling * 0.97)
        sf.write(args.out, mix.astype(np.float32), sr, subtype="PCM_24")
        lufs, tp = ebur128(args.out)
        if tp <= CEILING_DB + 0.05 and abs(lufs - TARGET) <= 0.3:
            break
        mix *= 10 ** ((TARGET - lufs) / 20)
        if tp > CEILING_DB:
            ceiling *= 10 ** ((CEILING_DB - tp) / 20)
    os.remove(tmp)
    print(json.dumps({"out": args.out, "lufs": round(lufs, 2), "true_peak_db": round(tp, 2), "seconds": round(n / sr, 2)}))


if __name__ == "__main__":
    main()
