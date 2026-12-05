import React from 'react';
import {clamp01, easeOut, prog} from '../lib';
import {contestedAt, takenAt} from './campaign';
import {POS} from './geo';
import {POSTS} from './posts';
import {C} from './theme';
import {L} from './tl';
import {MapLabel, Svg} from './ui';
import {Cam, toPx} from './ValleyMap';

export type SceneProps = {t: number; cam: Cam; valleyA: number; regionA: number};

export {takenAt};

/** The 49 strongpoints: they pop in during chapter 2 and stay; `glow` lights them all. */
export const PostsLayer: React.FC<{t: number; cam: Cam; alpha: number; glow: number}> = ({t, cam, alpha, glow}) => {
  const start = L('c2b').a + 0.5;
  if (alpha <= 0.001 || t < start) return null;
  const base = Math.min(16, Math.max(6, cam.s * 0.15));
  return (
    <Svg opacity={alpha}>
      {POSTS.map((p, i) => {
        const k = prog(t, start + i * 0.05, start + i * 0.05 + 0.35, easeOut);
        if (k <= 0.001) return null;
        const q = toPx(p, cam);
        const hq = p.cluster === 'center' && p.i === 0;
        const size = base * (hq ? 1.45 : 1) * (0.55 + 0.45 * k);
        const fell = takenAt(p.cluster, p.i);
        const taken = t >= fell;
        const tau = t - fell;
        const contested = !taken && contestedAt(p.cluster, p.i, t);
        const col = taken ? C.red : C.fr;
        const pulse = 0.5 + 0.5 * Math.sin(t * 5 + i);
        return (
          <g key={i} opacity={k}>
            {taken && tau < 0.7 ? (
              <circle cx={q.x} cy={q.y} r={size * (0.8 + 2.4 * easeOut(tau / 0.7))} fill="none" stroke={C.redHi} strokeWidth={0.6 + 2.6 * (1 - tau / 0.7)} opacity={1 - tau / 0.7} />
            ) : null}
            {glow > 0.001 && !taken ? (
              <rect x={q.x - size} y={q.y - size} width={size * 2} height={size * 2} fill={C.fr} opacity={0.18 * glow} />
            ) : null}
            <rect
              x={q.x - size / 2}
              y={q.y - size / 2}
              width={size}
              height={size}
              fill={taken ? C.red : C.bg}
              fillOpacity={0.9}
              stroke={col}
              strokeWidth={Math.max(1.6, size * 0.16) * (1 + 0.5 * glow)}
            />
            {contested ? (
              <g>
                <path d={`M ${q.x - size / 2} ${q.y + size / 2} L ${q.x + size / 2} ${q.y - size / 2} L ${q.x + size / 2} ${q.y + size / 2} Z`} fill={C.red} />
                <rect x={q.x - size * 0.9} y={q.y - size * 0.9} width={size * 1.8} height={size * 1.8} fill="none" stroke={C.redHi} strokeWidth={1.4} opacity={0.35 + 0.5 * pulse} />
              </g>
            ) : null}
          </g>
        );
      })}
    </Svg>
  );
};

const LABELS: {p: {x: number; y: number}; text: string; dx: number; dy: number; anchor?: 'start' | 'middle' | 'end'}[] = [
  {p: POS.docLap, text: 'ĐỘC LẬP', dx: 18, dy: 6},
  {p: POS.himLam, text: 'HIM LAM', dx: 20, dy: 6},
  {p: POS.banKeo, text: 'BẢN KÉO', dx: -18, dy: 6, anchor: 'end'},
  {p: POS.hq, text: 'MƯỜNG THANH', dx: -26, dy: 30, anchor: 'end'},
  {p: POS.hongCum, text: 'HỒNG CÚM', dx: 22, dy: 6},
];

/** Place names in the basin, used whenever the valley is on screen. */
export const ValleyLabels: React.FC<{cam: Cam; alpha: number; river?: boolean}> = ({cam, alpha, river = true}) => {
  if (alpha <= 0.001) return null;
  const rv = toPx({x: 1.75, y: 5.4}, cam);
  return (
    <Svg opacity={alpha}>
      {LABELS.map((l) => {
        const q = toPx(l.p, cam);
        return <MapLabel key={l.text} x={q.x + l.dx} y={q.y + l.dy} text={l.text} anchor={l.anchor} size={17} />;
      })}
      {river ? <MapLabel x={rv.x + 14} y={rv.y} text="SÔNG NẬM RỐM" size={14} color="rgba(120,160,172,0.85)" weight={400} /> : null}
    </Svg>
  );
};

export const fade = (t: number, a: number, b: number) => clamp01(Math.min((t - a) / 0.5, (b - t) / 0.5));
