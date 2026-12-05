import React from 'react';
import {clamp01, easeIn, easeInOut, easeOut, prog, rand} from '../lib';
import {CLOCK, campaignDay} from './campaign';
import {C, F, H, W} from './theme';
import {VMask} from './ui';

export type XY = [number, number];

/** Dense samples of a Catmull-Rom curve through `pts`, so drawn lines and things moving on them agree. */
export const crSample = (pts: XY[], per = 12): XY[] => {
  const n = pts.length;
  if (n < 2) return pts.slice();
  const out: XY[] = [];
  for (let i = 0; i < n - 1; i++) {
    const p0 = pts[Math.max(0, i - 1)];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[Math.min(n - 1, i + 2)];
    for (let j = 0; j < per; j++) {
      const u = j / per;
      const u2 = u * u;
      const u3 = u2 * u;
      out.push([
        0.5 * (2 * p1[0] + (-p0[0] + p2[0]) * u + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * u2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * u3),
        0.5 * (2 * p1[1] + (-p0[1] + p2[1]) * u + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * u2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * u3),
      ]);
    }
  }
  out.push(pts[n - 1]);
  return out;
};

export const cumLen = (pts: XY[]) => {
  const acc = [0];
  for (let i = 1; i < pts.length; i++) acc.push(acc[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  return acc;
};

/** Point and heading (degrees) at distance `d` along a polyline. */
export const along = (pts: XY[], acc: number[], d: number) => {
  const total = acc[acc.length - 1];
  const dd = Math.min(Math.max(d, 0), total);
  let j = 1;
  while (j < acc.length - 1 && acc[j] < dd) j++;
  const seg = Math.max(1e-6, acc[j] - acc[j - 1]);
  const f = (dd - acc[j - 1]) / seg;
  const a = pts[j - 1];
  const b = pts[j];
  return {x: a[0] + (b[0] - a[0]) * f, y: a[1] + (b[1] - a[1]) * f, ang: (Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI};
};

/** The first fraction `k` of a polyline. */
export const head = (pts: XY[], acc: number[], k: number): XY[] => {
  const target = clamp01(k) * acc[acc.length - 1];
  const out: XY[] = [pts[0]];
  for (let i = 1; i < pts.length; i++) {
    if (acc[i] <= target) out.push(pts[i]);
    else {
      const p = along(pts, acc, target);
      out.push([p.x, p.y]);
      break;
    }
  }
  return out;
};

export const polyD = (pts: XY[]) => (pts.length < 2 ? '' : `M ${pts.map((p) => `${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join(' L ')}`);

/** A trench: the first `k` of a polyline drawn as a tight zigzag. */
export const zigzagD = (pts: XY[], k: number, amp = 3.2, step = 7) => {
  const acc = cumLen(pts);
  const len = clamp01(k) * acc[acc.length - 1];
  if (len < 2) return '';
  const out: string[] = [];
  for (let d = 0, i = 0; d <= len; d += step, i++) {
    const p = along(pts, acc, d);
    const r = (p.ang * Math.PI) / 180;
    const o = i === 0 ? 0 : i % 2 ? amp : -amp;
    out.push(`${(p.x - Math.sin(r) * o).toFixed(1)} ${(p.y + Math.cos(r) * o).toFixed(1)}`);
  }
  const end = along(pts, acc, len);
  out.push(`${end.x.toFixed(1)} ${end.y.toFixed(1)}`);
  return `M ${out.join(' L ')}`;
};

/** A supply line: drawn on to `k`, dashes flowing toward its end. */
export const Route: React.FC<{pts: XY[]; k: number; flow: number; color?: string; width?: number; dash?: string; opacity?: number}> = ({
  pts,
  k,
  flow,
  color = C.red,
  width = 2.6,
  dash = '10 8',
  opacity = 1,
}) => {
  if (k <= 0.001 || opacity <= 0.001) return null;
  const acc = cumLen(pts);
  return (
    <path
      d={polyD(head(pts, acc, k))}
      fill="none"
      stroke={color}
      strokeWidth={width}
      strokeDasharray={dash}
      strokeDashoffset={-flow}
      strokeLinecap="round"
      strokeLinejoin="round"
      opacity={opacity}
    />
  );
};

/** A burst where a shell lands; `tau` is seconds since impact. */
export const Flash: React.FC<{x: number; y: number; tau: number; r?: number; color?: string}> = ({x, y, tau, r = 22, color = C.redHi}) => {
  if (tau < 0 || tau > 0.7) return null;
  const p = tau / 0.7;
  return (
    <g>
      <circle cx={x} cy={y} r={r * (0.25 + 0.75 * easeOut(p))} fill="none" stroke={color} strokeWidth={2.4 * (1 - p) + 0.6} opacity={1 - p} />
      {tau < 0.25 ? <circle cx={x} cy={y} r={r * 0.4 * (1 - tau / 0.25)} fill={color} opacity={0.95} /> : null}
    </g>
  );
};

/** A shell's flight: quadratic arc from a gun to its target over `dur`, then a burst. */
export const Shell: React.FC<{from: {x: number; y: number}; to: {x: number; y: number}; t0: number; t: number; dur?: number; lift?: number; r?: number}> = ({
  from,
  to,
  t0,
  t,
  dur = 0.55,
  lift = 0.22,
  r = 18,
}) => {
  const tau = t - t0;
  if (tau < 0 || tau > dur + 0.7) return null;
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const cp = {x: (from.x + to.x) / 2 + dy * lift, y: (from.y + to.y) / 2 - Math.abs(dx) * lift - Math.hypot(dx, dy) * 0.18};
  if (tau > dur) return <Flash x={to.x} y={to.y} tau={tau - dur} r={r} />;
  const u = tau / dur;
  const pt = (v: number) => ({
    x: (1 - v) * (1 - v) * from.x + 2 * (1 - v) * v * cp.x + v * v * to.x,
    y: (1 - v) * (1 - v) * from.y + 2 * (1 - v) * v * cp.y + v * v * to.y,
  });
  const p = pt(u);
  const q = pt(Math.max(0, u - 0.16));
  return (
    <g>
      {tau < 0.18 ? <circle cx={from.x} cy={from.y} r={9 * (1 - tau / 0.18)} fill={C.redHi} opacity={0.8} /> : null}
      <line x1={q.x} y1={q.y} x2={p.x} y2={p.y} stroke={C.redHi} strokeWidth={2.2} strokeLinecap="round" opacity={0.9} />
      <circle cx={p.x} cy={p.y} r={2.6} fill={C.cream} />
    </g>
  );
};

/** Side view of a loaded bicycle ("xe đạp thồ"), ground contact centred on (x, y). */
export const Bicycle: React.FC<{x: number; y: number; size?: number; load?: number; color?: string; loadColor?: string; opacity?: number}> = ({
  x,
  y,
  size = 220,
  load = 0.5,
  color = C.cream,
  loadColor = C.red,
  opacity = 1,
}) => {
  const s = size;
  const r = s * 0.25;
  const rear = {x: -s * 0.5, y: -r};
  const front = {x: s * 0.5, y: -r};
  const bb = {x: -s * 0.06, y: -r};
  const seat = {x: -s * 0.2, y: -r - s * 0.42};
  const headT = {x: s * 0.36, y: -r - s * 0.4};
  const bagH = s * (0.12 + 0.5 * load);
  const sw = Math.max(2, s * 0.018);
  return (
    <g transform={`translate(${x} ${y})`} opacity={opacity}>
      {[rear, front].map((w, i) => (
        <g key={i}>
          <circle cx={w.x} cy={w.y} r={r} fill="none" stroke={color} strokeWidth={sw} />
          <circle cx={w.x} cy={w.y} r={r * 0.08} fill={color} />
        </g>
      ))}
      <path
        d={`M ${rear.x} ${rear.y} L ${bb.x} ${bb.y} L ${seat.x} ${seat.y} Z M ${seat.x} ${seat.y} L ${headT.x} ${headT.y} L ${bb.x} ${bb.y} M ${headT.x} ${headT.y} L ${front.x} ${front.y}`}
        fill="none"
        stroke={color}
        strokeWidth={sw}
        strokeLinejoin="round"
      />
      {/* loads lashed either side of the frame */}
      <rect x={-s * 0.42} y={-r - s * 0.36 - bagH} width={s * 0.34} height={bagH} rx={s * 0.03} fill={loadColor} opacity={0.92} />
      <rect x={-s * 0.05} y={-r - s * 0.34 - bagH * 0.9} width={s * 0.34} height={bagH * 0.9} rx={s * 0.03} fill={loadColor} opacity={0.75} />
      {/* steering pole tied to the handlebar, push pole on the seat post */}
      <line x1={headT.x} y1={headT.y} x2={headT.x + s * 0.18} y2={headT.y - s * 0.32} stroke={color} strokeWidth={sw} strokeLinecap="round" />
      <line x1={seat.x} y1={seat.y} x2={seat.x - s * 0.34} y2={seat.y - s * 0.12} stroke={color} strokeWidth={sw} strokeLinecap="round" />
    </g>
  );
};

export const Crosshair: React.FC<{x: number; y: number; r?: number; k?: number; color?: string}> = ({x, y, r = 11, k = 1, color = C.redHi}) => {
  if (k <= 0.001) return null;
  const rr = r * (0.6 + 0.4 * k);
  return (
    <g opacity={k}>
      <circle cx={x} cy={y} r={rr} fill="none" stroke={color} strokeWidth={1.8} />
      {[0, 90, 180, 270].map((a) => {
        const c = Math.cos((a * Math.PI) / 180);
        const s = Math.sin((a * Math.PI) / 180);
        return <line key={a} x1={x + c * rr * 0.45} y1={y + s * rr * 0.45} x2={x + c * rr * 1.45} y2={y + s * rr * 1.45} stroke={color} strokeWidth={1.8} />;
      })}
    </g>
  );
};

/** Full-frame rain; `o` is its strength. */
export const Rain: React.FC<{t: number; o: number; n?: number}> = ({t, o, n = 170}) => {
  if (o <= 0.001) return null;
  const span = H * 1.3;
  return (
    <svg width={W} height={H} style={{position: 'absolute', inset: 0, opacity: o}}>
      {Array.from({length: n}, (_, i) => {
        const speed = 1300 + rand(i + 500) * 700;
        const len = 26 + rand(i + 700) * 40;
        const y = ((t * speed + rand(i + 900) * span) % span) - H * 0.15;
        const x = rand(i) * (W + 320) - 160 - y * 0.22;
        return <line key={i} x1={x} y1={y} x2={x - len * 0.22} y2={y + len} stroke={C.cream} strokeWidth={1.3} opacity={0.22 + 0.25 * rand(i + 1300)} />;
      })}
    </svg>
  );
};

/** Two stacked states of a short string; the new one rolls up from below. */
const Roll2: React.FC<{from: string; to: string; p: number; color?: string}> = ({from, to, p, color}) =>
  from === to || p >= 1 ? (
    <span style={{color}}>{to}</span>
  ) : (
    <span style={{display: 'inline-grid', overflow: 'hidden', verticalAlign: 'bottom'}}>
      <span style={{gridArea: '1 / 1', transform: `translateY(${-p * 100}%)`, opacity: 1 - p}}>{from}</span>
      <span style={{gridArea: '1 / 1', transform: `translateY(${(1 - p) * 100}%)`, opacity: p, color}}>{to}</span>
    </span>
  );

/** Date, hour and day count of the siege, top right, rolling forward as the narration moves on. */
export const CampaignClock: React.FC<{t: number; end: number; hide?: [number, number][]}> = ({t, end, hide = []}) => {
  const first = CLOCK[0];
  if (t < first.at - 0.1 || t > end) return null;
  let i = 0;
  while (i + 1 < CLOCK.length && CLOCK[i + 1].at <= t) i++;
  const cur = CLOCK[i];
  const prev = CLOCK[Math.max(0, i - 1)];
  const p = i === 0 ? 1 : prog(t, cur.at, cur.at + 0.55, easeInOut);
  const date = (k: typeof cur) => `${k.d}.${k.m}.1954`;
  const day = (k: typeof cur) => `NGÀY ${campaignDay(k.d, k.m)} / 56`;
  let o = Math.min(prog(t, first.at - 0.1, first.at + 0.5, easeOut), 1 - prog(t, end - 0.4, end, easeIn));
  for (const [a, b] of hide) o *= 1 - Math.min(prog(t, a, a + 0.35), 1 - prog(t, b - 0.35, b));
  if (o <= 0.001) return null;
  const timeOld = prev.time ?? '';
  const timeNew = cur.time ?? '';
  const timeShown = timeNew || (p < 1 ? timeOld : '');
  return (
    <div style={{position: 'absolute', right: 90, top: 62, textAlign: 'right', opacity: o}}>
      <div style={{fontFamily: F.mono, fontSize: 19, letterSpacing: '0.24em', color: 'rgba(236,228,208,0.62)', marginBottom: 6}}>
        <VMask k={prog(t, first.at, first.at + 0.6, easeOut)}>
          <Roll2 from={day(prev)} to={day(cur)} p={p} />
        </VMask>
      </div>
      <div style={{fontFamily: F.mono, fontWeight: 600, fontSize: 42, letterSpacing: '0.05em', color: C.cream}}>
        <VMask k={prog(t, first.at, first.at + 0.75, easeOut)}>
          <Roll2 from={date(prev)} to={date(cur)} p={p} />
        </VMask>
      </div>
      {timeShown ? (
        <div style={{fontFamily: F.mono, fontSize: 28, letterSpacing: '0.12em', color: C.creamDim, marginTop: 4, opacity: timeNew ? 1 : 1 - p}}>
          <Roll2 from={timeOld || timeNew} to={timeNew || timeOld} p={timeNew ? p : 1} />
        </div>
      ) : null}
    </div>
  );
};
