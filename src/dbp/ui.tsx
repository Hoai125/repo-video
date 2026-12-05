import React from 'react';
import {AbsoluteFill} from 'remotion';
import {clamp01, easeIn, easeInOut, easeOut, prog} from '../lib';
import {C, F, H, W} from './theme';
import {CHAPTERS, SUBS, env} from './tl';

export type XY = {x: number; y: number};

/** Masked reveal with room above for stacked Vietnamese diacritics. */
export const VMask: React.FC<{k: number; children: React.ReactNode; tilt?: number}> = ({k, children, tilt = 4}) => (
  <span
    style={{
      display: 'inline-block',
      overflow: 'hidden',
      verticalAlign: 'bottom',
      padding: '0.34em 0.08em 0.2em',
      margin: '-0.34em -0.08em -0.2em',
    }}
  >
    <span
      style={{
        display: 'inline-block',
        transform: `translateY(${(1 - k) * 125}%) rotate(${(1 - k) * tilt}deg)`,
        transformOrigin: '0% 100%',
      }}
    >
      {children}
    </span>
  </span>
);

const Words: React.FC<{text: string; t: number; a: number; stagger?: number; dur?: number}> = ({
  text,
  t,
  a,
  stagger = 0.06,
  dur = 0.75,
}) => {
  const words = text.split(' ');
  const st = Math.min(stagger, 1.1 / Math.max(1, words.length));
  return (
    <>
      {words.map((w, i) => (
        <React.Fragment key={i}>
          <VMask k={prog(t, a + i * st, a + i * st + dur, easeOut)}>{w}</VMask>
          {i < words.length - 1 ? ' ' : ''}
        </React.Fragment>
      ))}
    </>
  );
};

/** Chapter card in the centre that docks into a small header, top left. */
export const ChapterLayer: React.FC<{t: number}> = ({t}) => {
  const ch = CHAPTERS.find((c) => t >= c.start && t < c.end);
  if (!ch || ch.id === 'c0' || ch.id === 'c10') return null;
  const local = t - ch.start;
  const appear = prog(local, 0.15, 0.9, easeOut);
  const dock = prog(local, ch.lead - 1.3, ch.lead - 0.35, easeInOut);
  const gone = prog(t, ch.end - 0.5, ch.end - 0.05, easeIn);
  const card = appear * (1 - dock);
  return (
    <AbsoluteFill style={{pointerEvents: 'none'}}>
      <AbsoluteFill style={{background: C.bg, opacity: 0.66 * card}} />
      {card > 0.001 ? (
        <AbsoluteFill
          style={{
            alignItems: 'center',
            justifyContent: 'center',
            opacity: card,
            transform: `translate(${-dock * 360}px, ${-dock * 240}px) scale(${1 - 0.4 * dock})`,
          }}
        >
          <div style={{textAlign: 'center'}}>
            <div style={{fontFamily: F.mono, fontSize: 22, letterSpacing: '0.34em', color: C.muted}}>
              <VMask k={prog(local, 0.2, 0.9, easeOut)}>{ch.label}</VMask>
            </div>
            <div
              style={{
                marginTop: 18,
                fontFamily: F.serif,
                fontWeight: 700,
                fontSize: 108,
                lineHeight: 1.14,
                letterSpacing: '-0.01em',
                color: C.cream,
              }}
            >
              <Words text={ch.title} t={local} a={0.35} stagger={0.09} dur={0.8} />
            </div>
            <div style={{marginTop: 24, fontFamily: F.mono, fontSize: 24, letterSpacing: '0.2em', color: C.creamDim}}>
              <VMask k={prog(local, 0.75, 1.5, easeOut)}>{ch.dates}</VMask>
            </div>
          </div>
        </AbsoluteFill>
      ) : null}
      <div style={{position: 'absolute', left: 84, top: 62, opacity: dock * (1 - gone)}}>
        <div style={{fontFamily: F.mono, fontSize: 15, letterSpacing: '0.26em', color: C.muted}}>
          {ch.label} · {ch.dates}
        </div>
        <div style={{marginTop: 6, fontFamily: F.serif, fontWeight: 700, fontSize: 31, color: C.cream}}>{ch.title}</div>
      </div>
    </AbsoluteFill>
  );
};

export const Subtitles: React.FC<{t: number}> = ({t}) => {
  for (let i = 0; i < SUBS.length; i++) {
    const s = SUBS[i];
    const end = Math.min(s.b + 0.45, i + 1 < SUBS.length ? SUBS[i + 1].a - 0.06 : s.b + 0.6);
    if (t < s.a - 0.1 || t >= end) continue;
    const o = Math.min(prog(t, s.a - 0.1, s.a + 0.08), 1 - prog(t, end - 0.14, end));
    return (
      <div style={{position: 'absolute', left: 0, right: 0, bottom: 56, display: 'flex', justifyContent: 'center', opacity: o}}>
        <div
          style={{
            maxWidth: 1460,
            textAlign: 'center',
            fontFamily: F.sans,
            fontWeight: 500,
            fontSize: 33,
            lineHeight: 1.36,
            color: C.cream,
            textShadow: '0 2px 10px rgba(0,0,0,0.95), 0 0 3px rgba(0,0,0,0.9)',
          }}
        >
          {s.text}
        </div>
      </div>
    );
  }
  return null;
};

/** Date and time block, top right by default. `date2` rolls in at `rollAt`. */
export const DateStamp: React.FC<{
  t: number;
  a: number;
  b: number;
  date: string;
  date2?: string;
  rollAt?: number;
  time?: string;
  note?: string;
  top?: number;
  right?: number;
}> = ({t, a, b, date, date2, rollAt = Infinity, time, note, top = 62, right = 90}) => {
  const o = env(t, a, b, 0.45, 0.4);
  if (o <= 0.001) return null;
  const roll = date2 ? prog(t, rollAt, rollAt + 0.55, easeInOut) : 0;
  return (
    <div style={{position: 'absolute', right, top, textAlign: 'right', opacity: o}}>
      {note ? (
        <div style={{fontFamily: F.mono, fontSize: 17, letterSpacing: '0.24em', color: 'rgba(236,228,208,0.62)', marginBottom: 6}}>{note}</div>
      ) : null}
      <div style={{fontFamily: F.mono, fontWeight: 600, fontSize: 42, letterSpacing: '0.05em', color: C.cream}}>
        <VMask k={prog(t, a, a + 0.75, easeOut)}>
          {date2 ? (
            <span style={{display: 'inline-grid', overflow: 'hidden', verticalAlign: 'bottom'}}>
              <span style={{gridArea: '1 / 1', transform: `translateY(${-roll * 100}%)`, opacity: 1 - roll}}>{date}</span>
              <span style={{gridArea: '1 / 1', transform: `translateY(${(1 - roll) * 100}%)`, opacity: roll, color: C.redHi}}>
                {date2}
              </span>
            </span>
          ) : (
            date
          )}
        </VMask>
      </div>
      {time ? (
        <div style={{fontFamily: F.mono, fontSize: 28, letterSpacing: '0.12em', color: C.creamDim, marginTop: 4}}>
          <VMask k={prog(t, a + 0.15, a + 0.9, easeOut)}>{time}</VMask>
        </div>
      ) : null}
    </div>
  );
};

/** Kicker plus a line of text, revealed word by word, gone at `b`. */
export const Scrim: React.FC<{k?: number}> = ({k = 1}) => (
  <div
    style={{
      position: 'absolute',
      inset: '-70px -110px',
      zIndex: -1,
      opacity: k,
      background: `radial-gradient(closest-side, ${C.bg}e6, ${C.bg}b3 55%, ${C.bg}00)`,
    }}
  />
);

export const Callout: React.FC<{
  t: number;
  a: number;
  b: number;
  x: number;
  y: number;
  kicker?: string;
  text: string;
  size?: number;
  width?: number;
  align?: 'left' | 'center' | 'right';
  serif?: boolean;
  italic?: boolean;
  color?: string;
  kickerColor?: string;
  kickerSize?: number;
  note?: string;
  /** dark halo behind the text, for callouts that sit over map lines */
  scrim?: boolean;
}> = ({t, a, b, x, y, kicker, text, size = 46, width = 760, align = 'left', serif = true, italic = false, color = C.cream, kickerColor = 'rgba(236,228,208,0.62)', kickerSize = 19, note, scrim = false}) => {
  if (t < a - 0.05 || t > b) return null;
  const o = 1 - prog(t, b - 0.4, b, easeIn);
  const left = align === 'left' ? x : align === 'center' ? x - width / 2 : x - width;
  return (
    <div style={{position: 'absolute', left, top: y, width, textAlign: align, opacity: o, transform: `translateY(${-8 * (1 - o)}px)`, isolation: 'isolate'}}>
      {scrim ? <Scrim k={prog(t, a, a + 0.5, easeOut)} /> : null}
      {kicker ? (
        <div style={{fontFamily: F.mono, fontSize: kickerSize, fontWeight: kickerSize > 24 ? 600 : 400, letterSpacing: kickerSize > 24 ? '0.08em' : '0.24em', color: kickerColor, marginBottom: 12}}>
          <VMask k={prog(t, a, a + 0.6, easeOut)}>{kicker}</VMask>
        </div>
      ) : null}
      <div
        style={{
          fontFamily: serif ? F.serif : F.sans,
          fontWeight: serif ? 700 : 600,
          fontStyle: italic ? 'italic' : 'normal',
          fontSize: size,
          lineHeight: 1.2,
          color,
        }}
      >
        <Words text={text} t={t} a={a + 0.12} />
      </div>
      {note ? (
        <div style={{marginTop: 14, fontFamily: F.sans, fontSize: 24, lineHeight: 1.35, color: C.creamDim, opacity: prog(t, a + 0.6, a + 1.2, easeOut)}}>
          {note}
        </div>
      ) : null}
    </div>
  );
};

const fmt = (n: number) => Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');

/** A number that counts up, with a label under it. */
export const BigNumber: React.FC<{
  t: number;
  a: number;
  b: number;
  value: number;
  x: number;
  y: number;
  label: string;
  size?: number;
  color?: string;
  dur?: number;
  prefix?: string;
  suffix?: string;
  kicker?: string;
  align?: 'left' | 'right' | 'center';
}> = ({t, a, b, value, x, y, label, size = 110, color = C.cream, dur = 1.4, prefix = '', suffix = '', kicker, align = 'left'}) => {
  if (t < a - 0.05 || t > b) return null;
  const o = Math.min(prog(t, a, a + 0.3), 1 - prog(t, b - 0.4, b, easeIn));
  const v = value * prog(t, a, a + dur, easeOut);
  return (
    <div style={{position: 'absolute', left: align === 'left' ? x : undefined, right: align === 'right' ? W - x : undefined, top: y, opacity: o, textAlign: align}}>
      {kicker ? (
        <div style={{fontFamily: F.mono, fontSize: 19, letterSpacing: '0.24em', color: 'rgba(236,228,208,0.62)', marginBottom: 12}}>
          <VMask k={prog(t, a, a + 0.6, easeOut)}>{kicker}</VMask>
        </div>
      ) : null}
      <div style={{fontFamily: F.mono, fontWeight: 600, fontSize: size, lineHeight: 1, letterSpacing: '-0.02em', color}}>
        {prefix}
        {fmt(v)}
        {suffix ? <span style={{fontSize: size * 0.42, letterSpacing: '0.04em', marginLeft: size * 0.12}}>{suffix}</span> : null}
      </div>
      <div style={{marginTop: 10, fontFamily: F.sans, fontWeight: 500, fontSize: 28, color: C.creamDim}}>{label}</div>
    </div>
  );
};

export const quad = (A: XY, Cp: XY, B: XY, u: number) => ({
  x: (1 - u) * (1 - u) * A.x + 2 * (1 - u) * u * Cp.x + u * u * B.x,
  y: (1 - u) * (1 - u) * A.y + 2 * (1 - u) * u * Cp.y + u * u * B.y,
});
export const quadTan = (A: XY, Cp: XY, B: XY, u: number) => ({
  x: 2 * (1 - u) * (Cp.x - A.x) + 2 * u * (B.x - Cp.x),
  y: 2 * (1 - u) * (Cp.y - A.y) + 2 * u * (B.y - Cp.y),
});

/** Curved arrow in px drawn on to fraction `k` of its length; the head rides the tip. */
export const Arrow: React.FC<{
  id: string;
  from: XY;
  to: XY;
  k: number;
  bend?: number;
  color?: string;
  width?: number;
  head?: number;
  opacity?: number;
  dash?: string;
}> = ({id, from, to, k, bend = 0.15, color = C.red, width = 5, head = 20, opacity = 1, dash}) => {
  if (k <= 0.001 || opacity <= 0.001) return null;
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const cp = {x: (from.x + to.x) / 2 - dy * bend, y: (from.y + to.y) / 2 + dx * bend};
  const N = 48;
  const pts = Array.from({length: N + 1}, (_, i) => quad(from, cp, to, i / N));
  const acc = [0];
  for (let i = 1; i <= N; i++) acc.push(acc[i - 1] + Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y));
  const total = acc[N];
  const target = clamp01(k) * total;
  let j = 1;
  while (j < N && acc[j] < target) j++;
  const u = (j - 1 + (target - acc[j - 1]) / Math.max(1e-6, acc[j] - acc[j - 1])) / N;
  const P = quad(from, cp, to, u);
  const T = quadTan(from, cp, to, u);
  const tl = Math.hypot(T.x, T.y) || 1;
  const tx = T.x / tl;
  const ty = T.y / tl;
  const tip = {x: P.x + tx * head * 0.4, y: P.y + ty * head * 0.4};
  const bl = {x: P.x - tx * head * 0.6 + ty * head * 0.5, y: P.y - ty * head * 0.6 - tx * head * 0.5};
  const br = {x: P.x - tx * head * 0.6 - ty * head * 0.5, y: P.y - ty * head * 0.6 + tx * head * 0.5};
  const d = `M ${from.x} ${from.y} Q ${cp.x} ${cp.y} ${to.x} ${to.y}`;
  const shown = Math.max(0, clamp01(k) - (head * 0.45) / total);
  return (
    <g opacity={opacity}>
      {dash ? (
        <>
          <mask id={id} maskUnits="userSpaceOnUse" x={0} y={0} width={W} height={H}>
            <path d={d} fill="none" stroke="#fff" strokeWidth={width + 6} pathLength={1} strokeDasharray={`${shown} 2`} />
          </mask>
          <path d={d} fill="none" stroke={color} strokeWidth={width} strokeDasharray={dash} strokeLinecap="round" mask={`url(#${id})`} />
        </>
      ) : (
        <path d={d} fill="none" stroke={color} strokeWidth={width} strokeLinecap="round" pathLength={1} strokeDasharray={`${shown} 2`} />
      )}
      <polygon points={`${tip.x},${tip.y} ${bl.x},${bl.y} ${br.x},${br.y}`} fill={color} />
    </g>
  );
};

export const Parachute: React.FC<{x: number; y: number; size?: number; color?: string; opacity?: number}> = ({
  x,
  y,
  size = 16,
  color = C.fr,
  opacity = 1,
}) => (
  <g transform={`translate(${x} ${y})`} opacity={opacity}>
    <path d={`M ${-size} 0 Q 0 ${-size * 1.25} ${size} 0 Q ${size * 0.5} ${-size * 0.18} 0 0 Q ${-size * 0.5} ${-size * 0.18} ${-size} 0 Z`} fill={color} />
    <path
      d={`M ${-size} 0 L 0 ${size * 1.25} L ${size} 0 M 0 0 L 0 ${size * 1.25}`}
      stroke={color}
      strokeWidth={1}
      fill="none"
      opacity={0.8}
    />
    <rect x={-size * 0.12} y={size * 1.2} width={size * 0.24} height={size * 0.42} fill={color} />
  </g>
);

export const Plane: React.FC<{x: number; y: number; angle: number; size?: number; color?: string; opacity?: number}> = ({
  x,
  y,
  angle,
  size = 14,
  color = C.fr,
  opacity = 1,
}) => (
  <g transform={`translate(${x} ${y}) rotate(${angle}) scale(${size / 10})`} opacity={opacity}>
    <path d="M 10 0 L 3 -1.2 L -1 -8 L -3 -8 L -1 -1.4 L -7 -1.6 L -9 -4 L -10.5 -4 L -9.5 0 L -10.5 4 L -9 4 L -7 1.6 L -1 1.4 L -3 8 L -1 8 L 3 1.2 Z" fill={color} />
  </g>
);

/** Field gun seen from the side. */
export const Gun: React.FC<{x: number; y: number; size?: number; angle?: number; color?: string; opacity?: number}> = ({
  x,
  y,
  size = 14,
  angle = -25,
  color = C.red,
  opacity = 1,
}) => (
  <g transform={`translate(${x} ${y})`} opacity={opacity}>
    <line x1={0} y1={0} x2={size * 1.5 * Math.cos((angle * Math.PI) / 180)} y2={size * 1.5 * Math.sin((angle * Math.PI) / 180)} stroke={color} strokeWidth={size * 0.28} strokeLinecap="round" />
    <circle cx={0} cy={size * 0.25} r={size * 0.45} fill="none" stroke={color} strokeWidth={size * 0.18} />
    <line x1={0} y1={size * 0.25} x2={-size * 1.0} y2={size * 0.6} stroke={color} strokeWidth={size * 0.18} strokeLinecap="round" />
  </g>
);

export const Tank: React.FC<{x: number; y: number; size?: number; color?: string; opacity?: number}> = ({x, y, size = 12, color = C.fr, opacity = 1}) => (
  <g transform={`translate(${x} ${y})`} opacity={opacity}>
    <rect x={-size} y={-size * 0.45} width={size * 2} height={size * 0.9} rx={size * 0.35} fill={color} />
    <circle cx={-size * 0.1} cy={-size * 0.55} r={size * 0.42} fill={color} />
    <line x1={0} y1={-size * 0.6} x2={size * 1.35} y2={-size * 0.75} stroke={color} strokeWidth={size * 0.2} strokeLinecap="round" />
  </g>
);

/** Zig-zag ring of barbed wire, drawn on with `k`. */
export const WireRing: React.FC<{cx: number; cy: number; r: number; k?: number; color?: string; width?: number; opacity?: number}> = ({
  cx,
  cy,
  r,
  k = 1,
  color = C.frDim,
  width = 1.6,
  opacity = 1,
}) => {
  if (k <= 0.001 || r < 3) return null;
  const n = Math.max(16, Math.round((2 * Math.PI * r) / 9));
  const m = Math.max(2, Math.round(n * clamp01(k)));
  const pts = Array.from({length: m + 1}, (_, i) => {
    const a = (i / n) * Math.PI * 2 - Math.PI / 2;
    const rr = r + (i % 2 ? 4 : -4);
    return `${(cx + Math.cos(a) * rr).toFixed(1)},${(cy + Math.sin(a) * rr).toFixed(1)}`;
  });
  return <polyline points={pts.join(' ')} fill="none" stroke={color} strokeWidth={width} strokeLinejoin="round" opacity={opacity} />;
};

/** Radial spines around a strongpoint cluster: the "hedgehog". */
export const Spikes: React.FC<{cx: number; cy: number; r: number; k: number; n?: number; len?: number; color?: string}> = ({
  cx,
  cy,
  r,
  k,
  n = 18,
  len = 14,
  color = C.fr,
}) => {
  if (k <= 0.001) return null;
  return (
    <g>
      {Array.from({length: n}, (_, i) => {
        const p = clamp01(k * 1.6 - (i / n) * 0.6);
        if (p <= 0) return null;
        const a = (i / n) * Math.PI * 2;
        const r0 = r + 2;
        const r1 = r + 2 + len * p;
        return (
          <line
            key={i}
            x1={cx + Math.cos(a) * r0}
            y1={cy + Math.sin(a) * r0}
            x2={cx + Math.cos(a) * r1}
            y2={cy + Math.sin(a) * r1}
            stroke={color}
            strokeWidth={2}
            strokeLinecap="round"
          />
        );
      })}
    </g>
  );
};

export const Dim: React.FC<{o: number}> = ({o}) => (o > 0.001 ? <AbsoluteFill style={{background: C.bg, opacity: o}} /> : null);

export const Svg: React.FC<{children: React.ReactNode; opacity?: number}> = ({children, opacity = 1}) => (
  <svg width={W} height={H} style={{position: 'absolute', inset: 0, overflow: 'visible', opacity}}>
    {children}
  </svg>
);

/** Small mono map label with a halo so it reads over contours and rivers. */
export const MapLabel: React.FC<{x: number; y: number; text: string; size?: number; color?: string; anchor?: 'start' | 'middle' | 'end'; opacity?: number; weight?: number}> = ({
  x,
  y,
  text,
  size = 16,
  color = C.creamDim,
  anchor = 'start',
  opacity = 1,
  weight = 600,
}) =>
  opacity > 0.001 ? (
    <text
      x={x}
      y={y}
      textAnchor={anchor}
      fontFamily={F.mono}
      fontWeight={weight}
      fontSize={size}
      letterSpacing="0.16em"
      fill={color}
      stroke={C.bg}
      strokeWidth={5}
      strokeLinejoin="round"
      paintOrder="stroke"
      opacity={opacity}
    >
      {text}
    </text>
  ) : null;
