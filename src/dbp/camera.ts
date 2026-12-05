import {clamp01, easeInOut} from '../lib';
import {CH, L} from './tl';
import {frac} from './campaign';
import {FLAG_AT, BLAST_AT} from './beats';
import type {Cam} from './ValleyMap';

// Named views, centre in km from the command post, scale in px per km.
export const V = {
  title: {cx: -5, cy: -0.6, s: 80},
  indo: {cx: 154, cy: -596, s: 0.62},
  north: {cx: 160, cy: -40, s: 2.0},
  approach: {cx: 30, cy: 0, s: 9},
  valley: {cx: -0.2, cy: -0.6, s: 38},
  central: {cx: -0.3, cy: -0.6, s: 66},
  hq: {cx: 0.15, cy: 0.5, s: 290},
  attack: {cx: 1.5, cy: 1.0, s: 56},
  supply: {cx: 80, cy: -50, s: 1.75},
} satisfies Record<string, Cam>;

type Key = {at: number; dur: number; to: Cam};

// Log-scale zoom; the centre follows 1/s so a zoom-in settles on its target instead of sliding in at the end.
const interp = (a: Cam, b: Cam, p: number): Cam => {
  const s = Math.exp(Math.log(a.s) + (Math.log(b.s) - Math.log(a.s)) * p);
  const w = Math.abs(b.s - a.s) / a.s > 0.05 ? (1 / a.s - 1 / s) / (1 / a.s - 1 / b.s) : p;
  return {cx: a.cx + (b.cx - a.cx) * w, cy: a.cy + (b.cy - a.cy) * w, s};
};

const k = (at: number, dur: number, to: Cam): Key => ({at, dur, to});

const KEYS: Key[] = [
  // c0 — slow push on the title
  k(0, CH('c0').end, {cx: -4.7, cy: -0.6, s: 84}),
  // c1 — out to Indochina, north, into the valley for Castor, back out
  k(CH('c1').start + 0.3, 3.6, V.indo),
  k(L('c1h').a - 0.3, 2.8, V.north),
  k(L('c1d').a - 0.4, 3.0, {cx: -5, cy: -0.8, s: 40}),
  k(L('c1e2').a - 0.4, 2.8, V.north),
  k(L('c1f').a + 0.2, 2.4, {cx: 120, cy: -10, s: 2.6}),
  // c2 — into the basin, close on the command post, out to the air bridge, back
  k(CH('c2').start + 0.3, 3.4, V.valley),
  k(L('c2h').a - 0.3, 2.4, V.hq),
  k(L('c2c').a - 0.4, 2.2, V.central),
  k(L('c2f').a - 0.4, 2.6, V.north),
  k(L('c2g').a - 0.4, 2.6, {cx: -3.6, cy: -0.6, s: 38}),
  // c3 — the decision
  k(L('c3d2').a - 0.6, 2.4, V.attack),
  k(L('c3h').a - 0.4, 3.0, {cx: 0.8, cy: 0.4, s: 48}),
  // c4 — the whole north for the supply lines, down the Tuần Giáo road, Âu Lâu, the AA, into the basin
  k(CH('c4').start + 0.4, 3.4, V.supply),
  k(L('c4b').a - 0.4, 2.6, {cx: 14, cy: 12, s: 7}),
  k(L('c4d').a - 0.7, 2.4, V.supply),
  k(L('c4k').a - 0.4, 2.4, {cx: 130, cy: 12, s: 2.6}),
  k(L('c4l').a - 0.4, 2.8, {cx: 0.6, cy: 0.2, s: 22}),
  k(L('c4g').a - 0.6, 3.0, V.valley),
  // c5 — the first wave
  k(CH('c5').start + 0.3, 3.2, {cx: 0.6, cy: 1.2, s: 42}),
  k(L('c5m').a - 0.4, 2.4, {cx: -0.25, cy: 0.95, s: 120}),
  k(L('c5n').a - 0.4, 2.4, {cx: 2.15, cy: 1.65, s: 130}),
  k(L('c5b').a - 0.3, 1.8, {cx: 2.9, cy: 2.3, s: 60}),
  k(L('c5c').a + 0.4, 2.4, {cx: 2.0, cy: 1.75, s: 110}),
  k(L('c5e2').a - 0.4, 2.6, {cx: 0.75, cy: 4.6, s: 95}),
  k(L('c5o').a - 0.4, 2.4, {cx: -1.55, cy: 2.3, s: 100}),
  k(L('c5f').a - 0.4, 2.6, {cx: -0.8, cy: 2.2, s: 44}),
  // c6 — the noose
  k(CH('c6').start + 0.3, 3.0, {cx: -0.55, cy: 0.9, s: 80}),
  k(L('c6a').a - 0.4, 2.6, {cx: -0.6, cy: 0.4, s: 46}),
  k(L('c6c').a - 0.4, 2.4, {cx: 1.25, cy: 0.25, s: 100}),
  k(L('c6e').a - 0.4, 2.4, {cx: 0.55, cy: -0.42, s: 180}),
  k(L('c6f').a - 0.4, 2.6, {cx: -0.45, cy: 0.95, s: 92}),
  k(L('c6l').a - 0.3, 2.0, {cx: -1.05, cy: 1.3, s: 100}),
  k(L('c6g').a - 0.4, 2.6, {cx: -0.7, cy: 0.3, s: 60}),
  k(L('c6i').a - 0.4, 2.6, {cx: -0.9, cy: 0.2, s: 50}),
  // c7 — the third wave
  k(CH('c7').start + 0.3, 3.0, {cx: -0.5, cy: 0.3, s: 50}),
  k(frac('c7b', 0.5), 2.2, {cx: 0.3, cy: -0.35, s: 80}),
  k(L('c7c').a - 0.4, 2.6, {cx: -2.0, cy: -3.0, s: 30}),
  k(L('c7m').a - 0.3, 2.2, {cx: -0.9, cy: 0.2, s: 60}),
  k(L('c7f2').a - 0.4, 2.2, {cx: -0.4, cy: 0.1, s: 44}),
  k(L('c7g').a - 0.4, 2.2, {cx: 0.5, cy: -0.42, s: 130}),
  k(BLAST_AT + 1.0, 2.6, {cx: -0.5, cy: 0.3, s: 44}),
  k(L('c7h').a - 0.3, 2.4, {cx: 0.3, cy: -0.4, s: 110}),
  // c8 — 7 May
  k(CH('c8').start + 0.3, 3.0, {cx: 0.2, cy: 0.3, s: 150}),
  k(L('c8a2').a - 0.3, 2.4, {cx: -0.25, cy: 0.3, s: 110}),
  k(L('c8b').a - 0.3, 2.4, {cx: -0.35, cy: 0.1, s: 230}),
  k(FLAG_AT - 0.9, 2.2, {cx: 0.95, cy: 1.05, s: 260}),
  k(L('c8d').a - 0.2, 3.4, {cx: -0.9, cy: -2.0, s: 30}),
  // c9 — the outcome, then out to Indochina and Geneva's line
  k(CH('c9').start + 0.3, 3.0, {cx: -0.6, cy: -1.5, s: 30}),
  k(L('c9c').a - 0.6, 3.2, V.indo),
  k(L('c9d').a - 0.4, 2.6, {cx: 330, cy: -480, s: 2.6}),
  k(L('c9e').a - 0.4, 2.6, V.indo),
  // c10 — back into the valley
  k(CH('c10').start - 0.3, 3.8, V.title),
].sort((x, y) => x.at - y.at);

export const camAt = (t: number): Cam => {
  let cur: Cam = V.title;
  for (const key of KEYS) {
    if (t <= key.at) break;
    const p = easeInOut(clamp01((t - key.at) / key.dur));
    if (p < 1) return interp(cur, key.to, p);
    cur = key.to;
  }
  return cur;
};
