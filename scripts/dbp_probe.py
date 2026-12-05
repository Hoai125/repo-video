"""Spot-check the Điện Biên Phủ film at chosen times without rendering whole stretches.

usage: python3 scripts/dbp_probe.py [--name probe] [--scale 0.5] t1 t2 ...

Renders the DBPProbe composition (frame i = film at time ti) as JPEGs, then tiles them
4 across into out/sheets/<name>.png, each tile labelled with its time.
"""
import glob
import json
import os
import shutil
import subprocess
import sys
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parents[1]


def main() -> None:
    args = sys.argv[1:]
    name, scale = "probe", "0.5"
    if "--name" in args:
        i = args.index("--name")
        name = args[i + 1]
        del args[i : i + 2]
    if "--scale" in args:
        i = args.index("--scale")
        scale = args[i + 1]
        del args[i : i + 2]
    times = [float(a) for a in args]
    out_dir = ROOT / "out" / f"probe-{name}"
    shutil.rmtree(out_dir, ignore_errors=True)
    env = dict(os.environ)
    env.setdefault("REMOTION_BROWSER", glob.glob("/opt/pw-browsers/chromium_headless_shell-*/*/chrome-headless-shell")[0])
    subprocess.run(
        ["npx", "remotion", "render", "DBPProbe", str(out_dir), "--sequence", "--image-format=jpeg",
         f"--scale={scale}", "--concurrency=2", "--log=error", f"--props={json.dumps({'times': times})}"],
        cwd=ROOT, env=env, check=True,
    )
    frames = sorted(out_dir.glob("*.jpeg"), key=lambda p: int("".join(c for c in p.stem if c.isdigit()) or 0))
    tiles = [Image.open(f) for f in frames]
    w, h = tiles[0].size
    try:
        font = ImageFont.truetype("DejaVuSansMono-Bold.ttf", 26)
    except OSError:
        font = ImageFont.load_default()
    per = 12
    for n in range(0, len(tiles), per):
        group = list(zip(tiles[n : n + per], times[n : n + per]))
        cols = min(4, len(group))
        rows = (len(group) + cols - 1) // cols
        sheet = Image.new("RGB", (cols * w + (cols - 1) * 6, rows * h + (rows - 1) * 6), (40, 40, 40))
        draw = ImageDraw.Draw(sheet)
        for i, (img, t) in enumerate(group):
            x, y = (i % cols) * (w + 6), (i // cols) * (h + 6)
            sheet.paste(img, (x, y))
            draw.rectangle([x, y, x + 150, y + 34], fill=(0, 0, 0))
            draw.text((x + 8, y + 4), f"t={t:.2f}", fill=(255, 255, 255), font=font)
        suffix = "" if len(tiles) <= per else f"-{n // per + 1}"
        dest = ROOT / "out" / "sheets" / f"{name}{suffix}.png"
        dest.parent.mkdir(parents=True, exist_ok=True)
        sheet.save(dest)
        print(dest)


if __name__ == "__main__":
    main()
