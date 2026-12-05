import {Pt} from './geo';

// The 49 French strongpoints, grouped into the resistance centres they belonged to.
// Positions are schematic (km from the command post); the count matches the sources.
const RAW: Record<string, {name: string; pts: [number, number][]}> = {
  docLap: {name: 'Độc Lập', pts: [[0.62, 4.32], [0.8, 4.52]]},
  banKeo: {name: 'Bản Kéo', pts: [[-2.1, 2.2], [-1.9, 2.42], [-1.78, 2.16]]},
  himLam: {name: 'Him Lam', pts: [[2.28, 1.62], [2.5, 1.78], [2.44, 1.52]]},
  dominique: {name: 'Dominique', pts: [[1.1, 0.92], [1.35, 0.78], [1.55, 1.08], [1.25, 1.25], [0.85, 0.66]]},
  eliane: {name: 'Eliane', pts: [[1.0, 0.02], [0.86, -0.42], [1.14, -0.8], [0.62, -0.95], [0.46, -0.32], [0.5, 0.26]]},
  huguette: {
    name: 'Huguette',
    pts: [[-0.45, 2.05], [-0.05, 1.86], [-0.85, 1.55], [-0.55, 1.0], [-0.85, 0.6], [-1.05, 0.95], [-0.65, 0.05]],
  },
  center: {name: 'Mường Thanh', pts: [[0, 0], [-0.38, 0.22], [0.2, 0.36], [-0.3, -0.25], [0.15, -0.35], [-0.05, -0.62]]},
  claudine: {name: 'Claudine', pts: [[-0.55, -0.55], [-0.85, -0.3], [-0.45, -1.05], [-0.8, -0.85], [-0.25, -1.35], [-0.6, -1.55]]},
  lily: {name: 'Lily', pts: [[-1.45, -0.2], [-1.6, 0.3], [-1.35, -0.75]]},
  hongCum: {
    name: 'Hồng Cúm',
    pts: [[-0.38, -5.6], [-0.6, -5.35], [-0.15, -5.4], [-0.55, -5.85], [-0.2, -5.85], [-0.85, -5.6], [0.4, -5.3], [0.3, -5.6]],
  },
};

export type PostDef = Pt & {cluster: string; i: number};

export const POSTS: PostDef[] = Object.entries(RAW).flatMap(([cluster, c]) =>
  c.pts.map(([x, y], i) => ({x, y, cluster, i})),
);

export const CLUSTERS = Object.fromEntries(
  Object.entries(RAW).map(([k, c]) => {
    const cx = c.pts.reduce((s, p) => s + p[0], 0) / c.pts.length;
    const cy = c.pts.reduce((s, p) => s + p[1], 0) / c.pts.length;
    const r = Math.max(0.18, ...c.pts.map((p) => Math.hypot(p[0] - cx, p[1] - cy))) + 0.22;
    return [k, {name: c.name, x: cx, y: cy, r}];
  }),
) as Record<string, {name: string; x: number; y: number; r: number}>;

if (POSTS.length !== 49) throw new Error(`expected 49 strongpoints, got ${POSTS.length}`);
