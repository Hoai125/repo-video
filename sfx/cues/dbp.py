"""Sound design for the Điện Biên Phủ film: a bed and effects under the narration.

    python3 -m sfx sfx/cues/dbp.py

Every time comes from src/dbp/timeline.json, through the same offsets the scenes
use (a line's start/end, or a fraction of the way through it). The narration is
mixed in afterwards by scripts/dbp_mix.py, which ducks this bed under the voice
and masters the sum to -14 LUFS, so this sheet renders quietly on purpose.
"""

import math
import random

from sfx.synth import blip, boom, chime, click, drone, impact, pop, rain, riser, scratch, whoosh

TIMELINE = "src/dbp/timeline.json"
OUT = "public/dbp/bed.wav"
LONG = True  # ten minutes of sound: numpy-backed mixer, mastered later with the voice

# D minor, resolving to D major on the flag.
CH = {
    "Dm": [73.42, 110.0, 174.61, 220.0],
    "Bb": [58.27, 116.54, 174.61, 233.08],
    "Gm": [49.0, 98.0, 146.83, 233.08],
    "F": [87.31, 130.81, 174.61, 220.0],
    "C": [65.41, 130.81, 196.0, 261.63],
    "A": [55.0, 110.0, 164.81, 277.18],
    "D": [73.42, 110.0, 185.0, 293.66],
}
UP = [293.66, 349.23, 440.0, 523.25, 587.33]  # D minor pentatonic-ish, for small rising accents


def rnd(n):
    """Same pseudo-random as the scenes' rand(n) in src/lib.ts."""
    x = math.sin(n * 127.1 + 311.7) * 43758.5453
    return x - math.floor(x)


def score(mix, tl):
    L = {k: (v[0], v[1]) for k, v in tl["lines"].items()}
    C = {c["id"]: (c["start"], c["end"]) for c in tl["chapters"]}
    dur = tl["duration"]
    put = mix.put

    def a(i):
        return L[i][0]

    def b(i):
        return L[i][1]

    def frac(i, f):
        return L[i][0] + (L[i][1] - L[i][0]) * f

    blast = frac("c7g", 0.3)
    flag = a("c8c2") + 0.15

    # a few reusable takes so hundreds of hits stay quick to render
    near = [boom(1.0, far=0.25) for _ in range(4)]
    mid = [boom(1.2, far=0.55) for _ in range(5)]
    far = [boom(1.6, far=0.9) for _ in range(4)]
    flak = [pop(420, 160, 0.09) for _ in range(3)]
    streak = [whoosh(0.42, 900, 3400, peak=0.3, q=1.2) for _ in range(4)]
    dig = [click(380, 0.09) for _ in range(3)]

    def shell(t, gain=0.07, pan=0.0, takes=mid, n=0):
        put(t, takes[n % len(takes)], gain * (0.8 + 0.4 * rnd(n + 7)), max(-1, min(1, pan)))

    # ---- bed: one chord per beat of the story
    chords = [
        (0, CH["Dm"]),
        (a("c1h"), CH["Bb"]),
        (C["c2"][0], CH["Gm"]),
        (a("c2f"), CH["Bb"]),
        (C["c3"][0], CH["Dm"]),
        (a("c3d2"), CH["Gm"]),
        (a("c3g"), CH["A"]),
        (C["c4"][0], CH["F"]),
        (a("c4d"), CH["Bb"]),
        (a("c4k"), CH["C"]),
        (a("c4g"), CH["Dm"]),
        (a("c5d"), CH["Bb"]),
        (a("c5e2"), CH["Dm"]),
        (C["c6"][0], CH["Gm"]),
        (a("c6e"), CH["Bb"]),
        (a("c6i"), CH["A"]),
        (C["c7"][0], CH["Dm"]),
        (a("c7d"), CH["Gm"]),
        (a("c7f2"), CH["A"]),
        (blast + 1.4, CH["Dm"]),
        (flag, CH["D"]),
        (C["c9"][0], CH["Bb"]),
        (a("c9b"), CH["Gm"]),
        (a("c9c"), CH["F"]),
        (a("c9e"), CH["D"]),
    ]
    vol = [
        (0, 0), (2.5, 1.0),
        (a("c5d") - 0.3, 1.0), (a("c5d") + 0.3, 0.45), (b("c5d") + 0.6, 0.45), (b("c5d") + 1.4, 1.0),
        (blast - 1.2, 1.15), (blast - 0.15, 0.0), (blast + 1.4, 0.0), (blast + 3.0, 1.0),
        (flag, 1.0), (flag + 1.2, 2.3), (a("c8d") - 0.2, 2.3), (a("c8d") + 1.2, 1.0),
        (a("c9e"), 1.0), (C["c10"][0] + 2, 1.6), (dur - 4, 1.6), (dur - 0.3, 0),
    ]
    mix.pad(chords, vol, gain=0.05, detune=0.5, tremolo=0.11, xfade=1.6)

    # ---- c0 title and the chapter cards
    put(0.25, far[0], 0.28)
    for cid in ("c1", "c2", "c3", "c4", "c5", "c6", "c7", "c8", "c9"):
        put(C[cid][0] + 0.1, whoosh(1.4, 160, 700, peak=0.45, q=0.8), 0.07)
    put(C["c10"][0] + 0.4, far[1], 0.2)

    # ---- c1: out to Indochina, Castor, the lure
    put(C["c1"][0] + 0.3, whoosh(2.4, 260, 1300, peak=0.5), 0.06)
    for i in range(6):
        put(a("c1d") + 0.6 + i * 0.7, whoosh(0.9, 500, 1600, peak=0.4), 0.035, pan=0.2 + 0.1 * (i % 3))
    put(a("c1f") + 1.4, whoosh(1.6, 300, 1500, peak=0.55), 0.05)

    # ---- c2: 49 strongpoints pinned, the air bridge
    for i in range(0, 49, 2):
        put(a("c2b") + 0.5 + i * 0.05, click(1500 + i * 18, 0.04), 0.03, pan=-0.3 + 0.6 * rnd(i))
    put(a("c2f") + 1.9, drone(3.6, 104, 84, peak=0.6), 0.07, pan=0.35)
    put(a("c2f") + 2.6, drone(3.6, 98, 80, peak=0.55), 0.05, pan=-0.1)

    # ---- c3: the fast plan breaks; the steady one ticks forward
    put(frac("c3d2", 0.55), whoosh(0.7, 400, 3200, peak=0.7), 0.08)
    put(frac("c3g", 0.35), whoosh(0.9, 2600, 280, peak=0.3), 0.06)
    for i in range(14):
        put(frac("c3g", 0.7) + i * 0.32, click(880, 0.05), 0.04, pan=0.3 - i * 0.04)

    # ---- c4: the rear
    for i in range(3):
        put(a("c4h") + 0.2 + i * 0.45, whoosh(3.2, 180, 700, peak=0.6, q=0.7), 0.045, pan=0.4)
    put(frac("c4b", 0.22), scratch(2.4), 0.03)
    for j in range(16):
        t0 = a("c4k") + 0.4 + j * 0.42
        t = t0
        while t <= b("c4k") + 0.5:
            if t >= a("c4k") + 0.1:
                shell(t, 0.07, pan=0.2, takes=far, n=j * 3 + int((t - t0) / 2.6))
            t += 2.6
    for j in range(3):
        put(a("c4k") + 0.5 + j * 1.8, drone(4.0, 110, 86, peak=0.5), 0.04, pan=0.6 - j * 0.5)
    t = a("c4l") + 0.5
    n = 0
    while t < a("c4g") + 0.4:
        put(t, flak[n % 3], 0.05, pan=-0.6 + 1.2 * rnd(n + 400))
        t += 0.14 + 0.12 * rnd(n + 500)
        n += 1
    put(a("c4l") + 0.3, drone(5.0, 112, 88, peak=0.4), 0.05, pan=-0.4)
    for i in range(14):
        put(frac("c4g", 0.3) + i * 0.08, click(620, 0.06), 0.035, pan=-0.5 + rnd(i + 60))

    # ---- c5: the first wave. Impacts land when the scenes' shells do (launch + 0.55 s).
    hit = 0.55
    for i, f in enumerate([0.3, 0.38, 0.45, 0.52, 0.6, 0.66]):
        shell(frac("c5m", f) + hit, 0.09, pan=-0.1, takes=near, n=i)
    for i in range(40):
        shell(frac("c5b", 0.12) + i * 0.075 + rnd(i + 900) * 0.05 + hit, 0.06, pan=0.1, n=i)
    for i in range(26):
        shell(frac("c5b", 0.12) + 3.3 + i * 0.3 + hit, 0.05, pan=0.15, n=i + 40)
    for i in range(14):
        shell(frac("c5e2", 0.04) + i * 0.17 + hit, 0.06, pan=0.0, n=i + 70)
    for i in range(8):
        shell(frac("c5f", 0.25) + i * 0.55 + hit, 0.05, pan=-0.1, takes=far, n=i)
    for i, t in enumerate([frac("c5c", 0.55), frac("c5e2", 0.66), frac("c5o", 0.55)]):
        put(t, blip(146.83, 0.7, 0.28), 0.08)

    # ---- c6: the noose
    for i in range(3):
        put(frac("c6j", 0.22) + i * 0.2, click(1200, 0.05), 0.05)
    for i in range(4):
        put(frac("c6j", 0.62) + i * 0.6, whoosh(1.4, 1200, 400, peak=0.4), 0.03, pan=-0.2 + 0.2 * i)
    for i in range(11):
        put(a("c6a") + 0.4 + i * 0.28, scratch(2.6), 0.022, pan=-0.6 + 1.2 * rnd(i + 30))
    put(a("c6b"), scratch(b("c6b") - a("c6b") + 1.2), 0.025)
    for i in range(5):
        put(frac("c6c", 0.35) + i * 0.18, whoosh(1.0, 300, 1800, peak=0.7), 0.04, pan=0.4)
    for j in range(30):
        shell(frac("c6e", 0.5) + j * 0.085 + 0.42, 0.03, pan=0.1, takes=far, n=j)
    put(a("c6k") - 0.4, rain(b("c6k") - a("c6k") + 1.3), 0.12)
    cut = frac("c6f", 0.5)
    for i, tr0 in enumerate([a("c6f") + 0.2, a("c6f") + 0.5]):
        put(tr0, scratch(cut - tr0), 0.03, pan=-0.4 + 0.8 * i)
    shell(cut, 0.12, takes=near, n=1)
    put(frac("c6l", 0.5), blip(146.83, 0.7, 0.28), 0.07)
    for i in range(15):
        put(a("c6g") + 0.2 + i * 0.28, whoosh(1.1, 1300, 500, peak=0.35), 0.02, pan=-0.5 + rnd(i + 120))
    for i in range(14):
        put(frac("c6h", 0.15) + i * 0.1, click(2400, 0.03), 0.03, pan=-0.7 + 0.1 * i)

    # ---- c7: the third wave, the charge under A1
    for i in range(36):
        shell(a("c7a") + 0.3 + i * 0.09 + hit, 0.055, pan=-0.2 + 0.4 * rnd(i + 50), n=i)
    for i in range(10):
        put(a("c7m") + 0.2 + i * 0.22, whoosh(1.0, 1300, 500, peak=0.35), 0.02, pan=-0.3 + 0.3 * rnd(i + 210))
    t = frac("c7d", 0.15)
    n = 0
    while t < b("c7d"):
        put(t, dig[n % 3], 0.05, pan=0.3)
        t += 0.42 + 0.08 * rnd(n + 700)
        n += 1
    put(a("c7e") + 0.1, blip(110.0, 0.9, 0.35), 0.09)
    for i in range(72):
        t0 = a("c7f2") + 1.2 + (i // 36) * 1.9 + (i % 36) * 0.025
        put(t0, streak[i % 4], 0.018, pan=0.5 - 0.6 * rnd(i + 5))
        shell(t0 + 0.4, 0.025, takes=mid, n=i)
    put(blast - 5.5, riser(5.5), 0.12)
    put(blast, impact(1.8), 0.34)
    put(blast, near[2], 0.2)
    put(blast + 0.02, whoosh(2.2, 2400, 160, peak=0.08), 0.12)
    for i in range(8):
        put(blast + 0.9 + i * 0.05, whoosh(1.2, 300, 2000, peak=0.7), 0.035, pan=-0.8 + 0.23 * i)
    put(frac("c7h", 0.42), blip(146.83, 0.8, 0.3), 0.09)

    # ---- c8: 7 May. White flags, the bridge, the command post, the flag.
    for i, t in enumerate([frac("c8e", 0.72) - 0.45] + [frac("c8a2", 0.3) + k * 0.38 - 0.45 for k in (1, 3, 4, 5, 6, 7, 8)]):
        put(t, blip(UP[i % 5] * 2, 0.4, 0.1), 0.03, pan=-0.3 + 0.08 * i)
    put(frac("c8a2", 0.05), whoosh(1.6, 300, 1700, peak=0.6), 0.05, pan=0.3)
    put(frac("c8b", 0.42), far[2], 0.12)
    put(flag - 0.1, whoosh(1.4, 200, 1600, peak=0.85), 0.07)
    put(flag + 0.55, chime([293.66, 369.99, 440.0, 587.33], dur=4.5, tau=1.6), 0.16)
    put(flag + 1.6, chime([146.83, 220.0, 293.66], dur=5.0, tau=2.2), 0.09)
    for i in range(8):
        put(frac("c8d", 0.35) + i * 0.18, blip(UP[i % 5], 0.35, 0.1), 0.025, pan=-0.2)

    # ---- c9, c10: quiet, the line at the 17th parallel, the end
    put(frac("c9d", 0.5), scratch(1.4), 0.025, pan=0.2)
    put(a("c9e") + 0.4, chime([146.83, 185.0, 220.0, 293.66], dur=4.0, tau=1.8), 0.07)
