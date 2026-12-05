"""Narration for the Điện Biên Phủ film, generated with VieNeu-TTS (Apache-2.0) and checked with Whisper.

usage: python3 scripts/dbp_voice.py [chapter ids ...] [--force]

Writes public/dbp/vo/<line>.wav (48 kHz mono, silence-trimmed, level-matched) and merges
line durations plus the check results into public/dbp/vo/durations.json.
"""
import difflib
import json
import re
import sys
import time
import unicodedata
from pathlib import Path

import numpy as np
import soundfile as sf
import soxr

ROOT = Path(__file__).resolve().parents[1]
SCRIPT = ROOT / "src/dbp/script.json"
OUT = ROOT / "public/dbp/vo"
SR = 48000
TARGET_RMS_DB = -20.0
MIN_MATCH = 0.80
RETRIES = 3

DIG = ["không", "một", "hai", "ba", "bốn", "năm", "sáu", "bảy", "tám", "chín"]


def read3(n: int, full: bool) -> list[str]:
    h, t, u = n // 100, (n // 10) % 10, n % 10
    w: list[str] = []
    if h or full:
        w += [DIG[h], "trăm"]
    if t == 0:
        if u and (h or full):
            w.append("linh")
        if u:
            w.append(DIG[u])
    elif t == 1:
        w.append("mười")
        if u == 5:
            w.append("lăm")
        elif u:
            w.append(DIG[u])
    else:
        w += [DIG[t], "mươi"]
        w += {1: ["mốt"], 4: ["tư"], 5: ["lăm"]}.get(u, [DIG[u]] if u else [])
    return w


def num_words(n: int) -> list[str]:
    if n == 0:
        return ["không"]
    groups = []
    while n:
        groups.append(n % 1000)
        n //= 1000
    w: list[str] = []
    for i in range(len(groups) - 1, -1, -1):
        if groups[i]:
            w += read3(groups[i], i < len(groups) - 1)
            if i:
                w.append(["", "nghìn", "triệu", "tỷ"][i])
    return w


def words(s: str) -> list[str]:
    s = unicodedata.normalize("NFC", s.lower())
    s = re.sub(r"(?<=\d)[.,](?=\d{3}\b)", "", s)  # 16.200 -> 16200
    s = re.sub(r"\bkm\b", "ki lô mét", s)
    s = re.sub(r"\bkg\b", "ki lô gam", s)
    out: list[str] = []
    for tok in re.findall(r"\d+|[^\W\d_]+", s):
        out += num_words(int(tok)) if tok.isdigit() else [tok]
    return out


def trim_and_level(a: np.ndarray) -> np.ndarray:
    hop = SR // 100
    frames = len(a) // hop
    rms = np.sqrt(np.mean(a[: frames * hop].reshape(frames, hop) ** 2, axis=1) + 1e-12)
    loud = np.where(20 * np.log10(rms / rms.max()) > -40)[0]
    pad = int(0.06 * SR)
    a = a[max(0, loud[0] * hop - pad) : min(len(a), (loud[-1] + 1) * hop + pad)]
    voiced = rms[loud]
    gain = 10 ** ((TARGET_RMS_DB - 20 * np.log10(np.median(voiced))) / 20)
    a = a * gain
    peak = np.abs(a).max()
    if peak > 0.95:
        a *= 0.95 / peak
    fade = int(0.02 * SR)
    a[:fade] *= np.linspace(0, 1, fade)
    a[-fade:] *= np.linspace(1, 0, fade)
    return a.astype(np.float32)


def main() -> None:
    args = [a for a in sys.argv[1:] if not a.startswith("--")]
    force = "--force" in sys.argv
    script = json.loads(SCRIPT.read_text())
    OUT.mkdir(parents=True, exist_ok=True)
    meta_path = OUT / "durations.json"
    meta = json.loads(meta_path.read_text()) if meta_path.exists() else {}

    from faster_whisper import WhisperModel
    from vieneu import Vieneu

    tts = Vieneu()
    asr = WhisperModel("small", device="cpu", compute_type="int8", cpu_threads=2)

    for ch in script["chapters"]:
        if args and ch["id"] not in args:
            continue
        for line in ch["lines"]:
            path = OUT / f"{line['id']}.wav"
            if path.exists() and not force and line["id"] in meta:
                continue
            expected = words(line["say"])
            best = None
            for attempt in range(1, RETRIES + 1):
                t = time.time()
                audio = np.asarray(tts.infer(line["say"], voice=script["voice"], temperature=script["temperature"]), dtype=np.float32)
                audio = trim_and_level(audio)
                mono16 = soxr.resample(audio, SR, 16000).astype(np.float32)
                segs, _ = asr.transcribe(mono16, language="vi", beam_size=5, vad_filter=False)
                heard = " ".join(s.text.strip() for s in segs)
                ratio = difflib.SequenceMatcher(a=expected, b=words(heard)).ratio()
                dur = len(audio) / SR
                rate = len(expected) / dur
                ok = ratio >= MIN_MATCH and 3.2 <= rate <= 6.5
                print(f"{line['id']} try {attempt}: {dur:5.1f}s {rate:.2f} syl/s match {ratio:.2f} ({time.time() - t:.0f}s)", flush=True)
                if best is None or ratio > best[1]:
                    best = (audio, ratio, heard, rate)
                if ok:
                    break
            audio, ratio, heard, rate = best
            sf.write(str(path), audio, SR, subtype="PCM_16")
            meta[line["id"]] = {"dur": round(len(audio) / SR, 3), "match": round(ratio, 3), "rate": round(rate, 2), "heard": heard}
            meta_path.write_text(json.dumps(meta, ensure_ascii=False, indent=1))
            if ratio < MIN_MATCH:
                print(f"   CHECK {line['id']}: heard: {heard}", flush=True)


if __name__ == "__main__":
    main()
