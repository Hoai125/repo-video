import {rand} from '../lib';

// Schematic map of the Mường Thanh basin in km, origin at the French command post, x east, y north.
// Relative positions follow period maps; distances are approximate (shown on screen as "sơ đồ minh họa").

export type Pt = {x: number; y: number};
type XY = [number, number];

const f = (n: number) => n.toFixed(3);

/** Closed Catmull–Rom spline through the points. */
export const closedPath = (pts: XY[]) => {
  const n = pts.length;
  let d = `M ${f(pts[0][0])} ${f(pts[0][1])}`;
  for (let i = 0; i < n; i++) {
    const p0 = pts[(i - 1 + n) % n];
    const p1 = pts[i];
    const p2 = pts[(i + 1) % n];
    const p3 = pts[(i + 2) % n];
    d += ` C ${f(p1[0] + (p2[0] - p0[0]) / 6)} ${f(p1[1] + (p2[1] - p0[1]) / 6)} ${f(
      p2[0] - (p3[0] - p1[0]) / 6,
    )} ${f(p2[1] - (p3[1] - p1[1]) / 6)} ${f(p2[0])} ${f(p2[1])}`;
  }
  return d + ' Z';
};

/** Open Catmull–Rom spline through the points. */
export const openPath = (pts: XY[]) => {
  const n = pts.length;
  let d = `M ${f(pts[0][0])} ${f(pts[0][1])}`;
  for (let i = 0; i < n - 1; i++) {
    const p0 = pts[Math.max(0, i - 1)];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[Math.min(n - 1, i + 2)];
    d += ` C ${f(p1[0] + (p2[0] - p0[0]) / 6)} ${f(p1[1] + (p2[1] - p0[1]) / 6)} ${f(
      p2[0] - (p3[0] - p1[0]) / 6,
    )} ${f(p2[1] - (p3[1] - p1[1]) / 6)} ${f(p2[0])} ${f(p2[1])}`;
  }
  return d;
};

type Hill = {x: number; y: number; r: number; rings: number; sx?: number; sy?: number; rot?: number; seed: number};

const HILLS: Hill[] = [
  // The ring of heights around the basin.
  {x: 5.3, y: 1.0, r: 3.0, rings: 7, sx: 0.8, sy: 1.25, rot: 10, seed: 1},
  {x: 4.8, y: -3.4, r: 2.7, rings: 6, sx: 0.85, sy: 1.2, rot: -15, seed: 2},
  {x: 5.1, y: 5.8, r: 2.8, rings: 7, rot: 25, seed: 3},
  {x: 1.6, y: 8.6, r: 2.6, rings: 6, sx: 1.2, sy: 0.85, seed: 4},
  {x: -3.1, y: 7.6, r: 2.5, rings: 6, seed: 5},
  {x: -5.3, y: 2.5, r: 2.9, rings: 7, sx: 0.8, sy: 1.2, rot: -8, seed: 6},
  {x: -5.1, y: -2.9, r: 2.7, rings: 6, sx: 0.85, sy: 1.15, seed: 7},
  {x: -4.5, y: -7.4, r: 2.6, rings: 6, seed: 8},
  {x: 4.2, y: -7.8, r: 2.5, rings: 6, seed: 9},
  {x: 9.8, y: 3.2, r: 3.3, rings: 8, seed: 10},
  {x: -9.8, y: 0.2, r: 3.4, rings: 8, seed: 11},
  {x: -9.4, y: 6.4, r: 3.0, rings: 7, seed: 12},
  {x: 9.4, y: -4.2, r: 3.1, rings: 7, seed: 13},
  {x: -9.2, y: -6.4, r: 3.0, rings: 7, seed: 14},
  {x: 9.0, y: 9.0, r: 3.0, rings: 7, seed: 15},
  {x: -13.5, y: 4.0, r: 3.0, rings: 7, seed: 16},
  {x: -13.0, y: -4.0, r: 3.2, rings: 7, seed: 17},
  // Knolls on the valley floor that became strongpoints.
  {x: 2.4, y: 1.7, r: 0.55, rings: 3, seed: 20},
  {x: 0.7, y: 4.4, r: 0.6, rings: 3, sx: 0.8, sy: 1.2, seed: 21},
  {x: -2.0, y: 2.3, r: 0.45, rings: 2, seed: 22},
  {x: 1.08, y: 0.1, r: 0.8, rings: 3, sx: 0.6, sy: 1.35, rot: 8, seed: 23},
];

const contourRings = (h: Hill) => {
  const ph = [1, 2, 3].map((i) => rand(h.seed * 7.3 + i) * Math.PI * 2);
  const rot = ((h.rot ?? 0) * Math.PI) / 180;
  return Array.from({length: h.rings}, (_, idx) => {
    const k = idx + 1;
    const rk = (h.r * k) / h.rings;
    const pts: XY[] = Array.from({length: 48}, (__, i) => {
      const th = (i / 48) * Math.PI * 2;
      const w =
        1 +
        0.14 * Math.sin(2 * th + ph[0] + k * 0.12) +
        0.08 * Math.sin(3 * th + ph[1] - k * 0.09) +
        0.05 * Math.sin(5 * th + ph[2]);
      const lx = Math.cos(th) * rk * w * (h.sx ?? 1);
      const ly = Math.sin(th) * rk * w * (h.sy ?? 1);
      return [h.x + lx * Math.cos(rot) - ly * Math.sin(rot), h.y + lx * Math.sin(rot) + ly * Math.cos(rot)];
    });
    return {d: closedPath(pts), major: k % 3 === 0 || k === h.rings};
  });
};

export const CONTOURS = HILLS.flatMap(contourRings);

export const FLOOR_D = (() => {
  const pts: XY[] = [];
  for (let y = 12; y >= -12; y--) pts.push([3.0 + 0.5 * Math.sin(y * 0.7 + 1) + 0.3 * Math.sin(y * 1.7), y]);
  for (let y = -12; y <= 12; y++) pts.push([-2.9 + 0.5 * Math.sin(y * 0.6 + 2) + 0.25 * Math.sin(y * 1.9), y]);
  return closedPath(pts);
})();

export const RIVER_D = openPath([
  [3.6, 10.5],
  [2.6, 7.4],
  [1.7, 5.6],
  [1.15, 3.6],
  [0.7, 2.0],
  [0.36, 0.8],
  [0.22, 0.05],
  [0.12, -1.0],
  [0.05, -2.6],
  [-0.15, -4.2],
  [-0.05, -5.4],
  [-0.35, -6.8],
  [-0.2, -8.6],
  [-0.5, -10.8],
]);

// Route 41 from Tuần Giáo comes in from the north-east past Him Lam, then runs south to Hồng Cúm.
export const ROAD_D = openPath([
  [9.0, 6.2],
  [6.6, 4.4],
  [4.6, 3.0],
  [3.2, 2.2],
  [2.4, 1.7],
  [1.3, 0.85],
  [0.45, 0.3],
  [0.05, -0.4],
  [-0.1, -2.2],
  [-0.25, -4.2],
  [-0.4, -5.6],
  [-0.6, -8.0],
]);

export const AIRSTRIPS = [
  {x: -0.3, y: 0.3, w: 0.12, h: 1.25, name: 'Sân bay Mường Thanh'},
  {x: -0.8, y: -6.2, w: 0.12, h: 0.95, name: 'Sân bay Hồng Cúm'},
];

export const POS = {
  hq: {x: 0, y: 0},
  himLam: {x: 2.4, y: 1.7},
  docLap: {x: 0.7, y: 4.4},
  banKeo: {x: -2.0, y: 2.3},
  d1: {x: 1.3, y: 0.75},
  c1: {x: 1.0, y: 0.02},
  a1: {x: 0.86, y: -0.42},
  c2: {x: 1.14, y: -0.8},
  p105: {x: -0.62, y: 2.2},
  p206: {x: -1.0, y: 1.6},
  p311: {x: -1.05, y: 0.62},
  p310: {x: -0.82, y: 0.04},
  hongCum: {x: -0.38, y: -5.6},
} satisfies Record<string, Pt>;
