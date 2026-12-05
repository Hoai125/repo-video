import React from 'react';
import {AIRSTRIPS, CONTOURS, FLOOR_D, Pt, RIVER_D, ROAD_D} from './geo';
import {C, F, H, W} from './theme';

/** Camera: centre in km and pixels per km. */
export type Cam = {cx: number; cy: number; s: number};

export const toPx = (p: Pt, cam: Cam) => ({
  x: W / 2 + (p.x - cam.cx) * cam.s,
  y: H / 2 - (p.y - cam.cy) * cam.s,
});

export const mapTransform = (cam: Cam) =>
  `translate(${W / 2 - cam.cx * cam.s} ${H / 2 + cam.cy * cam.s}) scale(${cam.s} ${-cam.s})`;

/** Terrain, river, road and airstrips. Strokes keep their pixel width at any zoom. */
export const MapBase: React.FC<{cam: Cam}> = ({cam}) => (
  <svg width={W} height={H} style={{position: 'absolute', inset: 0}}>
    <defs>
      <filter id="floorBlur" x="-30%" y="-10%" width="160%" height="120%">
        <feGaussianBlur stdDeviation={0.5} />
      </filter>
    </defs>
    <g transform={mapTransform(cam)}>
      <path d={FLOOR_D} fill={C.floor} filter="url(#floorBlur)" />
      {CONTOURS.map((c, i) => (
        <path
          key={i}
          d={c.d}
          fill="none"
          stroke={c.major ? C.contourHi : C.contour}
          strokeWidth={c.major ? 1.4 : 1}
          vectorEffect="non-scaling-stroke"
        />
      ))}
      <path
        d={ROAD_D}
        fill="none"
        stroke={C.road}
        strokeWidth={2}
        strokeDasharray="10 8"
        vectorEffect="non-scaling-stroke"
      />
      <path
        d={RIVER_D}
        fill="none"
        stroke={C.river}
        strokeWidth={5}
        strokeLinecap="round"
        vectorEffect="non-scaling-stroke"
      />
      {AIRSTRIPS.map((a) => (
        <rect
          key={a.name}
          x={a.x}
          y={a.y}
          width={a.w}
          height={a.h}
          fill="rgba(236,228,208,0.07)"
          stroke={C.creamDim}
          strokeWidth={1.5}
          vectorEffect="non-scaling-stroke"
        />
      ))}
    </g>
  </svg>
);

/** A strongpoint. `taken` 0→1 turns it from French grey to the accent red. */
export const Post: React.FC<{
  p: Pt;
  cam: Cam;
  label?: string;
  side?: 'r' | 'l';
  taken?: number;
  size?: number;
  labelSize?: number;
}> = ({p, cam, label, side = 'r', taken = 0, size = 16, labelSize = 19}) => {
  const {x, y} = toPx(p, cam);
  const stroke = taken > 0.5 ? C.red : C.fr;
  return (
    <g>
      <rect
        x={x - size / 2}
        y={y - size / 2}
        width={size}
        height={size}
        fill={taken > 0.5 ? C.red : C.bg}
        fillOpacity={taken > 0.5 ? 0.9 : 0.85}
        stroke={stroke}
        strokeWidth={2.4}
      />
      {label ? (
        <text
          x={side === 'r' ? x + size * 0.9 : x - size * 0.9}
          y={y + labelSize * 0.36}
          textAnchor={side === 'r' ? 'start' : 'end'}
          fontFamily={F.mono}
          fontWeight={600}
          fontSize={labelSize}
          letterSpacing="0.14em"
          fill={taken > 0.5 ? C.redHi : C.creamDim}
          stroke={C.bg}
          strokeWidth={6}
          strokeLinejoin="round"
          paintOrder="stroke"
        >
          {label}
        </text>
      ) : null}
    </g>
  );
};
