# 02 · Điện Biên Phủ: 56 ngày đêm

9 min 31 s · 1920×1080 · 30 fps · Vietnamese narration (AI male voice) with burned-in subtitles · stereo, −14 LUFS · source: [`src/dbp/`](../../src/dbp/)

A map-driven documentary on the 1954 Battle of Điện Biên Phủ, told as the road to victory: the French plan and Operation Castor, the fortress in the basin, Võ Nguyên Giáp's decision to postpone, the supply lines and bicycle porters, the three waves of attack, the flag on De Castries' bunker on 7 May 1954, and what the victory meant. One camera moves continuously from Indochina down to a single strongpoint, because the region map and the valley map share one kilometre grid.

## Prompt

> video noi ve cuoc chien tranh dien bien phu o viet nam thong diep la mo ta qua trinh chien thang ti le 16:9 do dai khoang 10 phut

("a video about the Điện Biên Phủ war in Vietnam; the message is to describe the process of victory; 16:9; about 10 minutes"). After the storyboard was approved:

> co them gong noi tu dong ai vaogiong nam

("add an automatic AI voice-over, male voice").

## Process

| Step | What happened |
| --- | --- |
| Script | 83 narration lines in `src/dbp/script.json`, each with a spoken form (numbers in words) and a subtitle form (digits) |
| Voice | VieNeu-TTS v3 Turbo (Apache-2.0, preset voice "Thiện Minh"), every line checked back with Whisper and regenerated if it misread a number — `scripts/dbp_voice.py` |
| Timeline | built from the measured length of each line — `scripts/dbp_timeline.py` → `src/dbp/timeline.json`; every visual beat hangs off a line's start or end |
| Maps | Natural Earth 50 m countries and rivers, projected to km around Điện Biên Phủ — `scripts/dbp_region.py`; the valley, hills and the 49 strongpoints are schematic |
| Picture | ten chapters in `src/dbp/scenes/Act1–3.tsx`, built and reviewed in three batches with contact sheets and spot checks (`scripts/dbp_probe.py`) |
| Sound | bed and effects from `sfx/cues/dbp.py` (artillery, planes, rain, the A1 charge, the flag), ducked under the voice and mastered by `scripts/dbp_mix.py` |
| Model | Claude Opus 5.5 |

Rebuild: `npm run dbp:timeline`, `npm run dbp:sfx`, `npm run dbp:mix`, `npm run dbp:render`, `npm run dbp:mux`.

## Data

Figures follow Vietnamese sources and are labelled as such on screen where they differ by side (the results card says "theo số liệu của Việt Nam"). Logistics totals: Bảo tàng Lịch sử Quốc gia (Tổng cục Hậu cần, 1978); Cao Văn Tỵ's 320 kg and the capture of strongpoint 507 and De Castries: Báo Nhân Dân; the flag at 17:30: Báo Lao Động, TTXVN/VietnamPlus. Map data: Natural Earth (public domain). The map is a diagram, not to scale, and says so in the opening frame.
