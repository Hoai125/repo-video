import type {Pt} from './geo';
import {L} from './tl';

/** A moment inside a narration line: 0 = its first word, 1 = its last. */
export const frac = (id: string, f: number) => L(id).a + (L(id).b - L(id).a) * f;

/** Day of the 56-day campaign: 13.3 is day 1, 7.5 is day 56. */
export const campaignDay = (d: number, m: number) => (m === 3 ? d - 12 : m === 4 ? 19 + d : 49 + d);

export type ClockKey = {at: number; d: number; m: number; time?: string};

/** The date (and hour, when the narration gives one) shown in the corner from the opening barrage on. */
export const CLOCK: ClockKey[] = [
  {at: L('c5a').a + 0.2, d: 13, m: 3},
  {at: frac('c5b', 0.05), d: 13, m: 3, time: '17:05'},
  {at: L('c5c').a + 0.1, d: 13, m: 3, time: '23:30'},
  {at: L('c5e2').a + 0.1, d: 15, m: 3, time: '02:00'},
  {at: frac('c5e2', 0.62), d: 15, m: 3, time: '06:30'},
  {at: L('c5o').a + 0.1, d: 17, m: 3},
  {at: L('c6j').a + 0.1, d: 27, m: 3},
  {at: L('c6c').a + 0.1, d: 30, m: 3, time: '18:00'},
  {at: L('c6e').a + 0.1, d: 30, m: 3},
  {at: frac('c6f', 0.45), d: 16, m: 4},
  {at: L('c6l').a + 0.1, d: 22, m: 4},
  {at: L('c6i').a + 0.1, d: 30, m: 4},
  {at: L('c7a').a + 0.1, d: 1, m: 5, time: '17:00'},
  {at: L('c7b').a + 0.1, d: 1, m: 5},
  {at: L('c7f2').a + 0.1, d: 6, m: 5},
  {at: frac('c7g', 0.04), d: 6, m: 5, time: '20:30'},
  {at: L('c7h').a + 0.1, d: 7, m: 5, time: '04:00'},
  {at: L('c8e').a + 0.1, d: 7, m: 5, time: '14:00'},
  {at: L('c8b').a + 0.1, d: 7, m: 5, time: '17:30'},
  {at: L('c8d').a + 0.1, d: 7, m: 5, time: '24:00'},
];

// When each strongpoint falls. Indices follow posts.ts. Later chapters fill in the rest.
const seq = (t0: number, step: number, n: number) => Array.from({length: n}, (_, i) => t0 + i * step);
const c7b = (i: number) => frac('c7b', 0.12) + i * 0.32;
const c8a = (i: number) => frac('c8a2', 0.3) + i * 0.38;
const FALLS: Record<string, (number | undefined)[]> = {
  himLam: seq(frac('c5c', 0.55), 0.35, 3),
  docLap: seq(frac('c5e2', 0.66), 0.3, 2),
  banKeo: seq(frac('c5o', 0.55), 0.2, 3),
  // 30.3 the hills east of the river; the rest of them in the third wave
  dominique: [frac('c6d', 0.25), frac('c6d', 0.25) + 0.25, c7b(1), c7b(4), frac('c6d', 0.25) + 0.5],
  // C1 (0) and A1 (1) are fought over from 30.3; A1 falls at 4:00 on 7.5, C2 (2) that morning
  eliane: [c7b(0), frac('c7h', 0.42), L('c8e').a - 0.6, c7b(2), c7b(5), frac('c6d', 0.25) + 0.75],
  // 22.4: 206 (2); the rest go in the third wave and on 7.5
  huguette: [c7b(3), c7b(6), frac('c6l', 0.5), c8a(4), c8a(6), c7b(7), c8a(8)],
  // 507 by the bridge raises the white flag at 14:00; the centre goes as the troops cross; the command post at 17:30
  center: [frac('c8b', 0.42), c8a(1), frac('c8e', 0.72), c8a(3), c8a(5), c8a(7)],
  claudine: seq(frac('c8b', 0.62), 0.16, 6),
  lily: seq(frac('c8b', 0.7), 0.2, 3),
  hongCum: seq(frac('c8d', 0.35), 0.18, 8),
};

/** White flags shown on strongpoints that surrendered rather than fell. */
export const WHITE_FLAGS: {cluster: string; i: number}[] = [
  {cluster: 'center', i: 2},
  {cluster: 'center', i: 1},
  {cluster: 'center', i: 3},
  {cluster: 'center', i: 4},
  {cluster: 'center', i: 5},
  {cluster: 'huguette', i: 3},
  {cluster: 'huguette', i: 4},
  {cluster: 'huguette', i: 6},
];

export const takenAt = (cluster: string, i: number): number => FALLS[cluster]?.[i] ?? Infinity;

/** C1 and A1: fought over hill by hill from 30.3. */
const CONTESTED: Record<string, [number, number][]> = {
  eliane: [
    [frac('c6d', 0.6), Infinity],
    [frac('c6d', 0.6), Infinity],
  ],
};

export const contestedAt = (cluster: string, i: number, t: number) => {
  const w = CONTESTED[cluster]?.[i];
  return !!w && t >= w[0] && t < Math.min(w[1], takenAt(cluster, i));
};

/** Vietnamese artillery dug into the hills around the basin (km from the command post). */
export const GUNS: Pt[] = [
  {x: 4.3, y: 2.1},
  {x: 4.6, y: 0.5},
  {x: 4.4, y: -0.9},
  {x: 4.1, y: 4.5},
  {x: 3.4, y: 5.5},
  {x: 4.0, y: -2.5},
  {x: 3.6, y: -3.8},
  {x: 0.9, y: 7.0},
  {x: 2.3, y: 7.3},
  {x: -2.5, y: 6.3},
  {x: -4.4, y: 3.3},
  {x: -4.4, y: 1.5},
  {x: -4.2, y: -2.0},
  {x: -4.0, y: -3.5},
];

/** Guns that open on Him Lam at 17:05 on 13.3. */
export const HIMLAM_GUNS = [0, 1, 3, 4, 2];

type XY = [number, number];
export type Trench = {pts: XY[]; a: number; dur: number};

// Approach trenches: dug from the hills down onto the valley floor after the first wave.
const RADIAL: XY[][] = [
  [[2.7, 2.0], [2.0, 1.5], [1.3, 1.55], [0.55, 1.45]],
  [[0.95, 4.1], [0.5, 3.3], [0.0, 2.75], [-0.3, 2.35]],
  [[-1.85, 2.45], [-1.5, 2.0], [-1.2, 1.8]],
  [[-3.1, 1.0], [-2.4, 0.85], [-1.85, 0.45]],
  [[-3.3, -0.6], [-2.5, -0.55], [-1.85, -0.35]],
  [[-2.7, -2.2], [-1.9, -1.75], [-1.0, -1.45]],
  [[2.4, -1.9], [1.9, -1.35], [1.45, -1.0]],
  [[2.6, -0.2], [1.9, -0.1], [1.35, 0.05]],
  [[2.6, 0.9], [2.1, 0.95], [1.75, 1.0]],
  [[0.9, -2.5], [0.45, -1.8], [0.05, -1.1]],
  [[-1.3, 3.1], [-0.95, 2.6], [-0.7, 2.35]],
];

export const TRENCHES: Trench[] = [
  ...RADIAL.map((pts, i) => ({pts, a: L('c6a').a + 0.4 + i * 0.28, dur: 2.6})),
  // 16.4: from west and east into the airfield until they meet across it
  {pts: [[-1.7, 1.25], [-1.1, 1.05], [-0.6, 1.0], [-0.22, 0.98]], a: L('c6f').a + 0.2, dur: frac('c6f', 0.5) - L('c6f').a - 0.2},
  {pts: [[0.75, 1.4], [0.35, 1.12], [0.0, 1.0], [-0.24, 0.98]], a: L('c6f').a + 0.5, dur: frac('c6f', 0.5) - L('c6f').a - 0.5},
];

/** Where the airfield is cut in two. */
export const AIR_CUT: Pt = {x: -0.23, y: 0.98};

/** The ring of trenches closing round the central sector. */
export const RING = {x: -0.05, y: 0.3, r0: 2.45, r1: 2.05, a: L('c6b').a, dur: (L('c6b').b - L('c6b').a) + 1.2};

// Supply lines (km, region map). Both southern lines join Route 41 at Mộc Châu; everything meets at Cò Nòi,
// then Sơn La, Tuần Giáo and the mountain road into the valley.
const TRUNK: XY[] = [
  [117.6, -35],
  [92.7, -6.3],
  [62, 8],
  [41.9, 22.4],
  [33, 25],
  [27, 17],
  [20, 19],
  [14, 10],
  [8, 9],
  [3, 3],
  [0, 0],
];

export const ROUTES: {id: string; label: string; pts: XY[]}[] = [
  {id: 'vb', label: 'VIỆT BẮC', pts: [[240, 70], [196.4, 36.8], [154.9, 23.5], ...TRUNK]},
  {id: 'lk3', label: 'LIÊN KHU 3', pts: [[306, -126], [240.9, -63.8], [167.3, -59.4], ...TRUNK]},
  {id: 'lk4', label: 'LIÊN KHU 4', pts: [[286.6, -174.4], [218.1, -112.4], [167.3, -59.4], ...TRUNK]},
];

/** Index in TRUNK-joined routes where the Tuần Giáo road starts (for highlighting it). */
export const TUAN_GIAO_ROAD: XY[] = TRUNK.slice(3);

/** The 17th parallel across Việt Nam on the region map (km). */
export const PARALLEL_17 = {y: -485.1, x0: 353.9, x1: 427.6};

/** Where the escape plan "Albatros" would have led: south-west, toward Laos. */
export const ALBATROS: Pt[] = [
  {x: -0.2, y: -0.9},
  {x: -0.9, y: -3.2},
  {x: -1.6, y: -6.6},
  {x: -3.4, y: -10.5},
];
