import React from 'react';
import region from './region.json';
import {Cam, mapTransform, toPx} from './ValleyMap';
import {Pt} from './geo';
import {C, F, H, W} from './theme';

type Region = {countries: {code: string; name: string; d: string}[]; rivers: {name: string; d: string}[]};
const R = region as Region;
const LAO = R.countries.find((c) => c.code === 'LAO');
const VNM = R.countries.find((c) => c.code === 'VNM');

// Places in km from the command post (equirectangular around Điện Biên Phủ).
export const PLACE = {
  dbp: {x: 0, y: 0},
  hanoi: {x: 294.2, y: -39.6},
  laiChau: {x: 14.4, y: 75.0},
  tuanGiao: {x: 41.9, y: 22.1},
  sonLa: {x: 93.1, y: -6.6},
  naSan: {x: 106.2, y: -19.6},
  auLau: {x: 196.4, y: 36.8},
  vietBac: {x: 240, y: 70},
  thanhHoa: {x: 286.6, y: -174.4},
  lk3: {x: 330, y: -105},
  haiPhong: {x: 384.0, y: -62.7},
  luangPrabang: {x: -90.8, y: -165.5},
  saigon: {x: 374.7, y: -1168.4},
} satisfies Record<string, Pt>;

export const COUNTRY_LABELS: {text: string; p: Pt; size: number}[] = [
  {text: 'VIỆT NAM', p: {x: 520, y: -860}, size: 22},
  {text: 'LÀO', p: {x: -60, y: -270}, size: 20},
  {text: 'CAMPUCHIA', p: {x: 195, y: -960}, size: 18},
  {text: 'THÁI LAN', p: {x: -260, y: -650}, size: 18},
  {text: 'TRUNG QUỐC', p: {x: 220, y: 340}, size: 20},
];

export const RegionMap: React.FC<{cam: Cam; alpha: number; vnGlow?: number; laoGlow?: number}> = ({
  cam,
  alpha,
  vnGlow = 0,
  laoGlow = 0,
}) => {
  if (alpha <= 0.001) return null;
  return (
    <svg width={W} height={H} style={{position: 'absolute', inset: 0, opacity: alpha}}>
      <g transform={mapTransform(cam)}>
        {R.countries.map((c) => (
          <path
            key={c.code}
            d={c.d}
            fill={c.code === 'VNM' ? C.landVN : C.land}
            fillRule="evenodd"
            stroke={c.code === 'VNM' ? C.borderVN : C.border}
            strokeWidth={c.code === 'VNM' ? 1.5 : 1.1}
            strokeLinejoin="round"
            vectorEffect="non-scaling-stroke"
          />
        ))}
        {R.rivers.map((r) => (
          <path
            key={r.name}
            d={r.d}
            fill="none"
            stroke={C.river}
            strokeWidth={1.4}
            opacity={0.85}
            vectorEffect="non-scaling-stroke"
          />
        ))}
        {VNM && vnGlow > 0.001 ? (
          <path d={VNM.d} fill="rgba(236,228,208,0.05)" fillRule="evenodd" stroke={C.cream} strokeWidth={2.2} opacity={vnGlow} vectorEffect="non-scaling-stroke" />
        ) : null}
        {LAO && laoGlow > 0.001 ? (
          <path d={LAO.d} fill="none" stroke={C.fr} strokeWidth={2.6} opacity={laoGlow} vectorEffect="non-scaling-stroke" />
        ) : null}
      </g>
    </svg>
  );
};

/** A town on the region map: dot plus mono label. */
export const Place: React.FC<{
  p: Pt;
  cam: Cam;
  label: string;
  alpha: number;
  color?: string;
  side?: 'r' | 'l' | 'b' | 't';
  size?: number;
  r?: number;
}> = ({p, cam, label, alpha, color = C.cream, side = 'r', size = 17, r = 5}) => {
  if (alpha <= 0.001) return null;
  const q = toPx(p, cam);
  const dx = side === 'r' ? r + 9 : side === 'l' ? -(r + 9) : 0;
  const dy = side === 'b' ? r + size + 4 : side === 't' ? -(r + 10) : size * 0.36;
  const anchor = side === 'r' ? 'start' : side === 'l' ? 'end' : 'middle';
  return (
    <g opacity={alpha}>
      <circle cx={q.x} cy={q.y} r={r} fill={color} />
      <text
        x={q.x + dx}
        y={q.y + dy}
        textAnchor={anchor}
        fontFamily={F.mono}
        fontWeight={600}
        fontSize={size}
        letterSpacing="0.12em"
        fill={color}
        stroke={C.bg}
        strokeWidth={5}
        strokeLinejoin="round"
        paintOrder="stroke"
      >
        {label}
      </text>
    </g>
  );
};
