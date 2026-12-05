"""Build the Điện Biên Phủ timeline from the narration, and mix the narration track.

usage: python3 scripts/dbp_timeline.py

Reads src/dbp/script.json and public/dbp/vo/durations.json.
Writes src/dbp/timeline.json (every chapter and line start/end in seconds) and public/dbp/vo.wav.
"""
import json
from pathlib import Path

import numpy as np
import soundfile as sf

ROOT = Path(__file__).resolve().parents[1]
SR = 48000


def main() -> None:
    script = json.loads((ROOT / "src/dbp/script.json").read_text())
    meta = json.loads((ROOT / "public/dbp/vo/durations.json").read_text())
    t = 0.0
    chapters, lines = [], {}
    for ch in script["chapters"]:
        start = t
        t += ch["lead"]
        ids = []
        for i, line in enumerate(ch["lines"]):
            d = meta[line["id"]]["dur"]
            lines[line["id"]] = [round(t, 3), round(t + d, 3)]
            ids.append(line["id"])
            t += d + line.get("hold", 0.0)
            if i < len(ch["lines"]) - 1:
                t += line.get("gap", script["gap"])
        t += ch["tail"]
        chapters.append({"id": ch["id"], "start": round(start, 3), "end": round(t, 3), "lines": ids})
    timeline = {"fps": 30, "duration": round(t, 3), "chapters": chapters, "lines": lines}
    (ROOT / "src/dbp/timeline.json").write_text(json.dumps(timeline, ensure_ascii=False, indent=1))

    mix = np.zeros(int((t + 1) * SR), dtype=np.float32)
    for lid, (a, _) in lines.items():
        wav, sr = sf.read(str(ROOT / f"public/dbp/vo/{lid}.wav"), dtype="float32")
        assert sr == SR
        i = int(round(a * SR))
        mix[i : i + len(wav)] += wav
    sf.write(str(ROOT / "public/dbp/vo.wav"), mix, SR, subtype="PCM_16")
    print(f"duration {t:.1f}s ({t / 60:.2f} min), {len(lines)} lines")
    for c in chapters:
        print(f"  {c['id']:4s} {c['start']:6.1f} → {c['end']:6.1f}  ({c['end'] - c['start']:.1f}s)")


if __name__ == "__main__":
    main()
