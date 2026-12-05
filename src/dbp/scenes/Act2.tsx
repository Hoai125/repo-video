import React from 'react';
import {easeIn, easeInOut, easeOut, lerp, prog, rand} from '../../lib';
import {AIR_CUT, GUNS, HIMLAM_GUNS, RING, ROUTES, TRENCHES, TUAN_GIAO_ROAD, frac, takenAt} from '../campaign';
import {AIRSTRIPS} from '../geo';
import {Bicycle, Crosshair, Flash, Rain, Route, Shell, XY, along, crSample, cumLen, head, polyD, zigzagD} from '../kit';
import {POSTS} from '../posts';
import {PLACE, Place} from '../RegionMap';
import {SceneProps} from '../stage';
import {C, F, W} from '../theme';
import {CH, L, env, live} from '../tl';
import {Arrow, BigNumber, Callout, Dim, Gun, MapLabel, Parachute, Plane, Scrim, Svg, VMask} from '../ui';
import {Cam, toPx} from '../ValleyMap';
import {SECTORS} from './Act1';

type P = {x: number; y: number};
const kmPx = (pts: XY[], cam: Cam): XY[] =>
  pts.map(([x, y]) => {
    const q = toPx({x, y}, cam);
    return [q.x, q.y] as XY;
  });
const postsOf = (cluster: string) => POSTS.filter((p) => p.cluster === cluster);
const CENTRE: P = {x: -0.05, y: 0.3};
/** When the first strongpoint of a cluster falls. */
const fallOf = (cluster: string) => Math.min(...postsOf(cluster).map((p) => takenAt(p.cluster, p.i)));

/** Shade behind the left-hand stat column so numbers read over the map. */
const PanelShade: React.FC<{o: number}> = ({o}) =>
  o > 0.001 ? (
    <div
      style={{
        position: 'absolute',
        inset: 0,
        opacity: o,
        background: `linear-gradient(to right, ${C.bg}f0 0%, ${C.bg}d9 30%, ${C.bg}00 52%)`,
      }}
    />
  ) : null;

/** Small red tag naming a strongpoint that has fallen. */
const Tag: React.FC<{t: number; a: number; b: number; p: P; cam: Cam; text: string; dx?: number; dy?: number; anchor?: 'start' | 'end'}> = ({
  t,
  a,
  b,
  p,
  cam,
  text,
  dx = 22,
  dy = -16,
  anchor = 'start',
}) => {
  const o = env(t, a, b, 0.4, 0.4);
  if (o <= 0.001) return null;
  const q = toPx(p, cam);
  return <MapLabel x={q.x + dx} y={q.y + dy} text={text} size={17} color={C.redHi} anchor={anchor} opacity={o} />;
};

/* ------------------------------------------------------------------ */
/* Chapter 4 — the rear: supply lines, roads, porters, bicycles        */
/* ------------------------------------------------------------------ */

// Cross-section of a mountain track, in screen px.
const PROFILE: XY[] = crSample(
  [
    [120, 770],
    [330, 700],
    [470, 600],
    [560, 520],
    [650, 505],
    [740, 590],
    [820, 770],
    [885, 805],
    [960, 700],
    [1080, 530],
    [1180, 410],
    [1265, 365],
    [1380, 405],
    [1520, 470],
    [1660, 452],
    [1800, 480],
  ],
  14,
);
const PROFILE_ACC = cumLen(PROFILE);
const distAtX = (x: number) => {
  let i = 0;
  while (i < PROFILE.length - 1 && PROFILE[i][0] < x) i++;
  return PROFILE_ACC[i];
};

const GunTow: React.FC<{t: number; g: number; o: number}> = ({t, g, o}) => {
  const d0 = distAtX(905);
  const d1 = distAtX(1235);
  const d = lerp(d0, d1, g);
  const p = along(PROFILE, PROFILE_ACC, d);
  const people = Array.from({length: 7}, (_, j) => along(PROFILE, PROFILE_ACC, d + 78 + j * 34));
  const walk = (j: number) => Math.sin(t * 7 + j * 1.3);
  const rope: string[] = [];
  const trail = {x: p.x + Math.cos((p.ang * Math.PI) / 180) * 38, y: p.y + Math.sin((p.ang * Math.PI) / 180) * 38 - 6};
  rope.push(`${trail.x.toFixed(1)} ${trail.y.toFixed(1)}`);
  people.forEach((q, j) => rope.push(`${(q.x + 3).toFixed(1)} ${(q.y - 19 + walk(j)).toFixed(1)}`));
  return (
    <g opacity={o}>
      <path d={`M ${rope.join(' L ')}`} fill="none" stroke={C.cream} strokeWidth={1.6} />
      {people.map((q, j) => {
        const lean = 9;
        const bob = walk(j) * 1.2;
        return (
          <g key={j}>
            <line x1={q.x} y1={q.y - 1} x2={q.x + lean * 0.7} y2={q.y - 25 + bob} stroke={C.cream} strokeWidth={3} strokeLinecap="round" />
            <line x1={q.x + 1} y1={q.y - 12 + bob * 0.5} x2={q.x - 7 + walk(j) * 3} y2={q.y + 1} stroke={C.cream} strokeWidth={2.6} strokeLinecap="round" />
            <circle cx={q.x + lean} cy={q.y - 32 + bob} r={5.2} fill={C.cream} />
          </g>
        );
      })}
      <g transform={`translate(${p.x} ${p.y}) rotate(${p.ang})`}>
        <line x1={0} y1={-20} x2={-62} y2={-34} stroke={C.red} strokeWidth={8} strokeLinecap="round" />
        <line x1={0} y1={-18} x2={40} y2={-6} stroke={C.red} strokeWidth={5} strokeLinecap="round" />
        <circle cx={0} cy={-18} r={18} fill={C.bg} stroke={C.red} strokeWidth={4} />
        <circle cx={0} cy={-18} r={3} fill={C.red} />
      </g>
    </g>
  );
};

export const C4: React.FC<SceneProps> = ({t, cam, regionA}) => {
  const ch = CH('c4');
  if (!live(t, ch.start, ch.end + 0.6)) return null;
  const px = (p: P) => toPx(p, cam);

  const routesA = regionA * env(t, L('c4h').a - 0.2, L('c4l').a + 0.4, 0.4, 0.8);
  const lk4 = env(t, L('c4i').a, L('c4i').b + 0.5, 0.5, 0.5);
  const flow = (t - L('c4h').a) * 34;
  const lines = ROUTES.map((r) => {
    const pts = crSample(kmPx(r.pts, cam), 10);
    return {r, pts, acc: cumLen(pts), km: cumLen(crSample(r.pts, 10))};
  });
  const road = prog(t, frac('c4b', 0.22), frac('c4b', 0.22) + 2.4, easeInOut) * (1 - prog(t, L('c4c').a - 0.2, L('c4c').a + 0.3));
  const roadPts = crSample(kmPx(TUAN_GIAO_ROAD, cam), 12);
  const roadAcc = cumLen(roadPts);
  const xs = env(t, L('c4c').a - 0.3, L('c4c').b + 0.5, 0.5, 0.45);
  const tow = prog(t, L('c4c').a + 0.2, L('c4c').b + 0.5, easeInOut);
  const panel = env(t, L('c4d').a - 0.1, L('c4f').b + 0.5, 0.5, 0.5);
  const bike = env(t, L('c4e').a, L('c4j').b + 0.5, 0.5, 0.45);
  const heavy = prog(t, frac('c4j', 0.35), frac('c4j', 0.35) + 0.9, easeInOut);
  const bombs = env(t, L('c4k').a + 0.1, L('c4k').b + 0.6, 0.3, 0.5);
  const aa = env(t, L('c4l').a - 0.2, L('c4g').a + 0.6, 0.4, 0.5);
  const au = px(PLACE.auLau);

  return (
    <>
      <Svg opacity={routesA}>
        {lines.map(({r, pts, acc, km}, i) => {
          const k = prog(t, L('c4h').a + 0.2 + i * 0.45, L('c4h').a + 3.6 + i * 0.45, easeInOut);
          const isLk4 = r.id === 'lk4';
          const o = isLk4 ? 1 : 1 - 0.6 * lk4;
          const w = isLk4 ? 3.2 + 2.4 * lk4 : 3.2;
          const kmTotal = km[km.length - 1];
          const start = pts[0];
          return (
            <g key={r.id}>
              <Route pts={pts} k={k} flow={flow} width={w} opacity={o} />
              {k > 0.999
                ? Array.from({length: 16}, (_, j) => {
                    const u = ((t - L('c4h').a) * (20 / kmTotal) + j / 16) % 1;
                    const q = along(pts, acc, u * acc[acc.length - 1]);
                    return <circle key={j} cx={q.x} cy={q.y} r={2.8} fill={C.redHi} opacity={o * Math.min(1, u * 12, (1 - u) * 12)} />;
                  })
                : null}
              <circle cx={start[0]} cy={start[1]} r={5} fill={C.red} opacity={o * prog(t, L('c4h').a + i * 0.45, L('c4h').a + 0.4 + i * 0.45)} />
              <MapLabel
                x={start[0] + 14}
                y={start[1] + 6}
                text={r.label}
                size={isLk4 ? 18 + 3 * lk4 : 18}
                color={isLk4 && lk4 > 0.01 ? C.redHi : C.cream}
                opacity={o * prog(t, L('c4h').a + i * 0.45, L('c4h').a + 0.6 + i * 0.45)}
              />
            </g>
          );
        })}
        {road > 0.001 ? (
          <g>
            <path d={polyD(head(roadPts, roadAcc, road))} fill="none" stroke={C.bg} strokeWidth={13} strokeLinecap="round" strokeLinejoin="round" opacity={0.8} />
            <path d={polyD(head(roadPts, roadAcc, road))} fill="none" stroke={C.red} strokeWidth={6} strokeLinecap="round" strokeLinejoin="round" />
          </g>
        ) : null}
        <Place p={PLACE.tuanGiao} cam={cam} label="TUẦN GIÁO" alpha={env(t, L('c4b').a, L('c4c').a + 0.2)} side="t" />
        <Place p={{x: 0, y: 0}} cam={cam} label="ĐIỆN BIÊN PHỦ" alpha={prog(t, L('c4h').a, L('c4h').a + 0.6) * (1 - prog(t, L('c4g').a - 0.4, L('c4g').a + 0.4))} color={C.redHi} side="b" r={6} />
        {/* Âu Lâu under the bombs */}
        {bombs > 0.001 ? (
          <g opacity={bombs}>
            {Array.from({length: 16}, (_, j) => {
              const t0 = L('c4k').a + 0.4 + j * 0.42;
              const off = {x: PLACE.auLau.x + (rand(j + 40) - 0.5) * 34, y: PLACE.auLau.y + (rand(j + 80) - 0.5) * 22};
              const q = px(off);
              return <Flash key={j} x={q.x} y={q.y} tau={(t - t0) % 2.6} r={26} color={C.fr} />;
            })}
            {[0, 1, 2].map((j) => {
              const u = ((t - L('c4k').a) * 0.16 + j * 0.33) % 1;
              const x = lerp(W + 80, -80, u);
              const y = au.y - 160 + j * 120 + Math.sin(u * 6 + j) * 20;
              return <Plane key={j} x={x} y={y} angle={180} size={18} opacity={Math.min(1, u * 8, (1 - u) * 8)} />;
            })}
            <Place p={PLACE.auLau} cam={cam} label="BẾN PHÀ ÂU LÂU · YÊN BÁI" alpha={1} side="r" />
          </g>
        ) : null}
      </Svg>

      {/* AA around the valley, first time in action */}
      <Svg opacity={aa}>
        {[
          {x: 3.3, y: 3.0},
          {x: 3.8, y: -1.0},
          {x: -3.4, y: 2.0},
          {x: -3.0, y: -2.3},
          {x: 1.0, y: 5.6},
          {x: 2.2, y: -4.6},
          {x: -1.6, y: 5.0},
          {x: -1.2, y: -4.8},
        ].map((g, i) => {
          const q = px(g);
          const k = prog(t, L('c4l').a + 0.4 + i * 0.12, L('c4l').a + 0.8 + i * 0.12, easeOut);
          return (
            <g key={i} opacity={k}>
              <circle cx={q.x} cy={q.y} r={10} fill={C.bg} stroke={C.red} strokeWidth={3} />
              <line x1={q.x - 4} y1={q.y - 6} x2={q.x - 12} y2={q.y - 26} stroke={C.red} strokeWidth={3} strokeLinecap="round" />
              <line x1={q.x + 4} y1={q.y - 6} x2={q.x + 12} y2={q.y - 26} stroke={C.red} strokeWidth={3} strokeLinecap="round" />
            </g>
          );
        })}
        {[0, 1, 2].map((j) => {
          const u = ((t - L('c4l').a) * 0.14 + j * 0.37) % 1;
          const from = px({x: -9 + j * 2, y: 6 - j * 3.5});
          const to = px({x: 9 - j * 1.5, y: -5 + j * 3});
          const x = lerp(from.x, to.x, u);
          const y = lerp(from.y, to.y, u);
          const ang = (Math.atan2(to.y - from.y, to.x - from.x) * 180) / Math.PI;
          const o = Math.min(1, u * 8, (1 - u) * 8);
          return (
            <g key={j} opacity={o}>
              <Plane x={x} y={y} angle={ang} size={24} />
              {Array.from({length: 4}, (_, b) => {
                const tau = (t * 1.7 + b * 0.37 + j * 0.21) % 1.2;
                const bx = x + (rand(Math.floor(t * 1.7 + b * 0.37) * 7 + b + j * 31) - 0.5) * 70;
                const by = y + (rand(Math.floor(t * 1.7 + b * 0.37) * 11 + b + j * 17) - 0.5) * 60;
                return <Flash key={b} x={bx} y={by} tau={tau} r={12} />;
              })}
            </g>
          );
        })}
      </Svg>

      {/* towing a gun by hand over the ridges */}
      {xs > 0.001 ? (
        <>
          <Dim o={0.9 * xs} />
          <Svg opacity={xs}>
            <path d={`${polyD(PROFILE)} L 1800 1080 L 120 1080 Z`} fill={C.floor} opacity={0.9} />
            <path d={polyD(PROFILE)} fill="none" stroke={C.creamDim} strokeWidth={2.2} />
            <GunTow t={t} g={tow} o={1} />
            <MapLabel x={1105} y={470} text="DỐC CAO" size={18} color={C.creamDim} anchor="end" />
            <MapLabel x={885} y={850} text="VỰC SÂU" size={18} color={C.creamDim} anchor="middle" />
          </Svg>
        </>
      ) : null}
      <Callout t={t} a={L('c4c').a} b={L('c4c').b + 0.5} x={150} y={170} width={900} kicker="VƯỢT DỐC CAO, VỰC SÂU" text="Kéo pháo bằng sức người" size={56} />

      <Callout
        t={t}
        a={frac('c4b', 0.12)}
        b={L('c4c').a - 0.1}
        x={150}
        y={280}
        width={640}
        kicker="TUẦN GIÁO → ĐIỆN BIÊN PHỦ · GẦN 100 KM"
        text="Đường ngựa đi được mở rộng cho xe và pháo"
        size={44}
        scrim
      />

      <PanelShade o={panel} />
      <BigNumber t={t} a={frac('c4d', 0.1)} b={L('c4i').a + 0.1} value={261000} x={150} y={250} kicker="HUY ĐỘNG HƠN" label="dân công" size={110} color={C.redHi} dur={1.6} />
      <BigNumber t={t} a={frac('c4d', 0.55)} b={L('c4i').a + 0.1} value={21000} x={150} y={520} kicker="GẦN" label="xe đạp thồ và xe thô sơ" size={80} dur={1.2} />
      <BigNumber t={t} a={frac('c4i', 0.06)} b={L('c4i').b + 0.4} value={186000} x={150} y={250} kicker="RIÊNG LIÊN KHU 4" label="lượt dân công" size={110} color={C.redHi} dur={1.4} />
      <BigNumber t={t} a={frac('c4i', 0.5)} b={L('c4i').b + 0.4} value={12000} x={150} y={520} label="xe đạp thồ" size={80} dur={1.0} />

      {bike > 0.001 ? (
        <div style={{position: 'absolute', left: 150, top: 230, opacity: bike}}>
          <div style={{fontFamily: F.mono, fontSize: 19, letterSpacing: '0.24em', color: 'rgba(236,228,208,0.62)', marginBottom: 12}}>
            <VMask k={prog(t, L('c4e').a, L('c4e').a + 0.6, easeOut)}>MỖI XE ĐẠP THỒ CHỞ</VMask>
          </div>
          <div style={{fontFamily: F.mono, fontWeight: 600, fontSize: 80, lineHeight: 1, color: heavy > 0.5 ? C.redHi : C.cream}}>
            <span style={{display: 'inline-grid', overflow: 'hidden', verticalAlign: 'bottom'}}>
              <span style={{gridArea: '1 / 1', transform: `translateY(${-heavy * 100}%)`, opacity: 1 - heavy, color: C.cream}}>
                100–200<span style={{fontSize: 34, marginLeft: 10}}>KG</span>
              </span>
              <span style={{gridArea: '1 / 1', transform: `translateY(${(1 - heavy) * 100}%)`, opacity: heavy, color: C.redHi}}>
                320<span style={{fontSize: 34, marginLeft: 10}}>KG</span>
              </span>
            </span>
          </div>
        </div>
      ) : null}
      <Svg opacity={bike}>
        <Bicycle x={400} y={720} size={270} load={lerp(0.45, 0.95, heavy)} />
        {/* load scale 0–350 kg */}
        {(() => {
          const x0 = 150;
          const x1 = 690;
          const kg = (v: number) => x0 + ((x1 - x0) * v) / 350;
          const y = 790;
          const fill = prog(t, frac('c4e', 0.3), frac('c4e', 0.3) + 0.8, easeOut);
          return (
            <g>
              <line x1={x0} y1={y} x2={x1} y2={y} stroke={C.creamDim} strokeWidth={2} />
              {[0, 100, 200, 300].map((v) => (
                <g key={v}>
                  <line x1={kg(v)} y1={y - 6} x2={kg(v)} y2={y + 6} stroke={C.creamDim} strokeWidth={2} />
                  <text x={kg(v)} y={y + 30} textAnchor="middle" fontFamily={F.mono} fontSize={17} fill={C.creamDim}>
                    {v}
                  </text>
                </g>
              ))}
              <rect x={kg(100)} y={y - 9} width={(kg(200) - kg(100)) * fill} height={18} fill={C.cream} opacity={0.75} />
              {heavy > 0.001 ? (
                <g>
                  <rect x={kg(200)} y={y - 9} width={(kg(320) - kg(200)) * heavy} height={18} fill={C.redHi} />
                  <line x1={kg(320)} y1={y - 22} x2={kg(320)} y2={y + 12} stroke={C.redHi} strokeWidth={3} opacity={heavy} />
                </g>
              ) : null}
            </g>
          );
        })()}
      </Svg>
      <Callout t={t} a={frac('c4j', 0.1)} b={L('c4j').b + 0.5} x={150} y={850} width={760} kicker="KIỆN TƯỚNG XE THỒ · DÂN CÔNG THANH HÓA" text="Cao Văn Tỵ" size={44} />

      <BigNumber t={t} a={frac('c4f', 0.05)} b={L('c4f').b + 0.5} value={25000} x={150} y={270} kicker="HƠN" suffix="TẤN" label="gạo" size={110} color={C.redHi} dur={1.4} />
      <BigNumber t={t} a={frac('c4f', 0.45)} b={L('c4f').b + 0.5} value={2000} x={150} y={540} kicker="GẦN" suffix="TẤN" label="thịt, thực phẩm khô" size={80} dur={1.0} />

      {bombs > 0.001 ? (
        <div style={{position: 'absolute', left: au.x + 60, top: au.y + 46, opacity: bombs, isolation: 'isolate'}}>
          <Scrim />
          <BigNumber t={t} a={frac('c4k', 0.4)} b={L('c4k').b + 0.6} value={2700} x={0} y={0} kicker="BOM ĐẠN TRÚT XUỐNG" suffix="TẤN" label="suốt 200 ngày đêm" size={84} color={C.fr} dur={1.2} />
        </div>
      ) : null}

      <Callout t={t} a={frac('c4l', 0.08)} b={L('c4g').a + 0.2} x={150} y={300} width={620} kicker="LẦN ĐẦU TIÊN" text="Một trung đoàn pháo cao xạ ra trận" size={46} scrim />
      <Callout t={t} a={frac('c4g', 0.05)} b={ch.end + 0.3} x={150} y={300} width={660} text="Sức mạnh của cả một dân tộc dồn về một lòng chảo" size={56} scrim />
    </>
  );
};

/* ------------------------------------------------------------------ */
/* Siege works that persist from chapter 4 on: guns, trenches, ring    */
/* ------------------------------------------------------------------ */

export const SiegeLayer: React.FC<{t: number; cam: Cam; alpha: number}> = ({t, cam, alpha}) => {
  const gunsIn = frac('c4g', 0.3);
  if (alpha <= 0.001 || t < gunsIn) return null;
  const c = toPx(CENTRE, cam);
  const ringK = prog(t, RING.a, RING.a + RING.dur, easeInOut);
  const r = lerp(RING.r0, RING.r1, prog(t, L('c6b').a, L('c6i').b, easeInOut));
  const ringPts: XY[] = Array.from({length: 73}, (_, i) => {
    const th = Math.PI / 2 - (i / 72) * Math.PI * 2;
    const rr = r * (1 + 0.06 * Math.sin(3 * th + 1) + 0.035 * Math.sin(5 * th + 2));
    return [CENTRE.x + Math.cos(th) * rr * 1.08, CENTRE.y + Math.sin(th) * rr] as XY;
  });
  const gunScale = Math.min(14, Math.max(8, cam.s * 0.3));
  return (
    <Svg opacity={alpha}>
      {TRENCHES.map((tr, i) => {
        const k = prog(t, tr.a, tr.a + tr.dur, easeInOut);
        if (k <= 0.001) return null;
        const d = zigzagD(crSample(kmPx(tr.pts, cam), 10), k, Math.min(4, Math.max(2.2, cam.s * 0.05)), Math.min(9, Math.max(5, cam.s * 0.11)));
        return (
          <g key={i}>
            <path d={d} fill="none" stroke={C.bg} strokeWidth={5} strokeLinejoin="round" opacity={0.65} />
            <path d={d} fill="none" stroke={C.red} strokeWidth={2} strokeLinejoin="round" />
          </g>
        );
      })}
      {ringK > 0.001 ? (
        <g>
          <path d={zigzagD(kmPx(ringPts, cam), ringK, 3, 7)} fill="none" stroke={C.bg} strokeWidth={5} strokeLinejoin="round" opacity={0.65} />
          <path d={zigzagD(kmPx(ringPts, cam), ringK, 3, 7)} fill="none" stroke={C.red} strokeWidth={2.2} strokeLinejoin="round" />
        </g>
      ) : null}
      {GUNS.map((g, i) => {
        const k = prog(t, gunsIn + i * 0.08, gunsIn + i * 0.08 + 0.4, easeOut);
        if (k <= 0.001) return null;
        const q = toPx(g, cam);
        const ang = (Math.atan2(c.y - q.y, c.x - q.x) * 180) / Math.PI;
        return <Gun key={i} x={q.x} y={q.y} size={gunScale} angle={ang} opacity={k} />;
      })}
    </Svg>
  );
};

/* ------------------------------------------------------------------ */
/* Chapter 5 — the first wave: Him Lam, Độc Lập, Bản Kéo               */
/* ------------------------------------------------------------------ */

const HL = postsOf('himLam');
const DL = postsOf('docLap');
const BK = postsOf('banKeo');
const STRIP = AIRSTRIPS[0];
const PLANES_PARKED: P[] = [
  {x: -0.06, y: 0.72},
  {x: -0.04, y: 1.18},
];

export const C5: React.FC<SceneProps> = ({t, cam, valleyA}) => {
  const ch = CH('c5');
  if (!live(t, ch.start, ch.end + 0.6)) return null;
  const px = (p: P) => toPx(p, cam);
  const jit = (p: P, n: number, a = 0.08) => ({x: p.x + (rand(n) - 0.5) * a * 2, y: p.y + (rand(n + 101) - 0.5) * a * 2});

  // shells — [gun, target, launch time]
  const shells: {g: P; to: P; t0: number; r?: number}[] = [];
  // morning: the airfield
  [0.3, 0.38, 0.45, 0.52, 0.6, 0.66].forEach((f, i) =>
    shells.push({g: GUNS[i % 2 ? 1 : 2], to: i === 2 ? PLANES_PARKED[0] : i === 4 ? PLANES_PARKED[1] : jit({x: STRIP.x + 0.06, y: STRIP.y + 0.25 + i * 0.17}, i + 7, 0.05), t0: frac('c5m', f)}),
  );
  // 17:05 — forty guns on Him Lam, then the barrage keeps up
  for (let i = 0; i < 40; i++) shells.push({g: GUNS[HIMLAM_GUNS[i % HIMLAM_GUNS.length]], to: jit(HL[(i * 7) % 3], i + 300), t0: frac('c5b', 0.12) + i * 0.075 + rand(i + 900) * 0.05});
  for (let i = 0; i < 26; i++) shells.push({g: GUNS[HIMLAM_GUNS[(i * 3) % HIMLAM_GUNS.length]], to: jit(HL[i % 3], i + 500), t0: frac('c5b', 0.12) + 3.3 + i * 0.3});
  // 15.3 — Độc Lập
  for (let i = 0; i < 14; i++) shells.push({g: GUNS[[7, 8, 4][i % 3]], to: jit(DL[i % 2], i + 700), t0: frac('c5e2', 0.04) + i * 0.17});
  // the airfield under constant fire
  for (let i = 0; i < 8; i++) shells.push({g: GUNS[i % 2 ? 1 : 0], to: jit({x: STRIP.x + 0.06, y: STRIP.y + 0.2 + (i % 4) * 0.28}, i + 800, 0.06), t0: frac('c5f', 0.25) + i * 0.55});

  const burn = (i: number) => prog(t, frac('c5m', i ? 0.6 : 0.45) + 0.55, frac('c5m', i ? 0.6 : 0.45) + 0.8);
  const hills = env(t, L('c5n').a, L('c5b').a + 0.4, 0.5, 0.5);
  const giot = env(t, L('c5d').a - 0.2, L('c5d').b + 0.6, 0.5, 0.5);
  const north = env(t, L('c5f').a, ch.end + 0.3, 0.7, 0.5);
  const sec = SECTORS[0];
  const sc = px(sec.c);

  return (
    <>
      <Svg opacity={valleyA}>
        {/* transports caught on the ground */}
        {PLANES_PARKED.map((p, i) => {
          const q = px(p);
          const b = burn(i);
          const o = env(t, L('c5m').a - 0.4, ch.end + 0.4, 0.5, 0.5);
          if (o <= 0.001) return null;
          const flicker = 0.75 + 0.25 * Math.sin(t * 23 + i * 2) * Math.sin(t * 9.7 + i);
          return (
            <g key={i} opacity={o}>
              {b > 0.001 ? <circle cx={q.x} cy={q.y} r={Math.max(10, cam.s * 0.14) * (1 + 0.15 * flicker)} fill={C.red} opacity={0.32 * b * flicker} /> : null}
              <Plane x={q.x} y={q.y} angle={-90} size={Math.max(9, cam.s * 0.13)} color={b > 0.5 ? C.redHi : C.fr} />
            </g>
          );
        })}
        {shells.map((s, i) => (
          <Shell key={i} from={px(s.g)} to={px(s.to)} t0={s.t0} t={t} r={Math.max(10, Math.min(24, cam.s * 0.16))} />
        ))}
        {/* three hills of Him Lam */}
        {hills > 0.001
          ? HL.map((p, i) => {
              const q = px(p);
              return <circle key={i} cx={q.x} cy={q.y} r={cam.s * 0.15} fill="none" stroke={C.cream} strokeWidth={1.8} strokeDasharray="4 5" opacity={hills * prog(t, frac('c5n', 0.35) + i * 0.15, frac('c5n', 0.35) + i * 0.15 + 0.4)} />;
            })
          : null}
        {/* attacks on Độc Lập */}
        <Arrow id="dl1" from={px({x: 0.45, y: 6.4})} to={px({x: 0.64, y: 4.62})} k={prog(t, frac('c5e2', 0.1), frac('c5e2', 0.1) + 1.1, easeOut)} opacity={env(t, frac('c5e2', 0.1), L('c5o').a, 0.2, 0.5)} width={6} head={22} bend={-0.1} />
        <Arrow id="dl2" from={px({x: 2.5, y: 5.7})} to={px({x: 0.95, y: 4.55})} k={prog(t, frac('c5e2', 0.16), frac('c5e2', 0.16) + 1.1, easeOut)} opacity={env(t, frac('c5e2', 0.16), L('c5o').a, 0.2, 0.5)} width={6} head={22} bend={0.12} />
        {/* the northern sector, gone */}
        {north > 0.001 ? (
          <g opacity={north}>
            <ellipse cx={sc.x} cy={sc.y} rx={sec.rx * cam.s} ry={sec.ry * cam.s} fill={C.red} fillOpacity={0.08} stroke={C.red} strokeWidth={2} strokeDasharray="8 7" />
          </g>
        ) : null}
        <MapLabel x={px({x: STRIP.x, y: STRIP.y}).x - 16} y={px({x: STRIP.x, y: STRIP.y + STRIP.h}).y + 6} text="SÂN BAY MƯỜNG THANH" size={17} color={C.cream} anchor="end" opacity={env(t, L('c5m').a, L('c5n').a - 0.2)} />
        <MapLabel x={px(PLANES_PARKED[1]).x + 28} y={px(PLANES_PARKED[1]).y - 18} text="2 MÁY BAY VẬN TẢI BỐC CHÁY" size={17} color={C.redHi} opacity={env(t, frac('c5m', 0.72), L('c5n').a - 0.2)} />
      </Svg>
      <Svg opacity={valleyA}>
        <Tag t={t} a={fallOf('himLam') + 0.6} b={ch.end + 0.3} p={HL[1]} cam={cam} text="HIM LAM · 13.3" />
        <Tag t={t} a={fallOf('docLap') + 0.6} b={ch.end + 0.3} p={DL[1]} cam={cam} text="ĐỘC LẬP · 15.3" />
        <Tag t={t} a={fallOf('banKeo') + 0.6} b={ch.end + 0.3} p={BK[0]} cam={cam} text="BẢN KÉO · 17.3 · RA HÀNG" dx={-22} anchor="end" />
      </Svg>

      <Callout t={t} a={frac('c5n', 0.15)} b={L('c5b').a + 0.2} x={150} y={280} width={700} kicker="MỤC TIÊU ĐẦU TIÊN" text="Him Lam" size={76} note="3 cứ điểm trên 3 quả đồi · 1 tiểu đoàn lê dương" scrim />
      <BigNumber t={t} a={frac('c5b', 0.2)} b={L('c5c').a + 0.3} value={40} x={150} y={280} kicker="ĐỒNG LOẠT KHAI HỎA" label="khẩu pháo nhằm vào Him Lam" size={150} color={C.redHi} dur={0.9} />
      <Callout t={t} a={frac('c5c', 0.55)} b={L('c5d').a} x={150} y={300} width={700} kicker="ĐÊM ĐẦU TIÊN" text="Him Lam bị tiêu diệt" size={56} scrim />

      <Dim o={0.8 * giot} />
      <Callout t={t} a={L('c5d').a + 0.1} b={L('c5d').b + 0.6} x={W / 2} y={360} width={1300} align="center" kicker="TIỂU ĐỘI TRƯỞNG" text="Phan Đình Giót" size={96} note="Lấy thân mình lấp lỗ châu mai · Him Lam, 13.3.1954" />

      <Callout t={t} a={frac('c5f', 0.08)} b={ch.end + 0.3} x={150} y={300} width={640} kicker="13 — 17.3.1954" text="Phân khu Bắc bị xóa sổ" size={58} scrim />
    </>
  );
};


/* ------------------------------------------------------------------ */
/* Chapter 6 — the second wave: trenches tighten round the centre      */
/* ------------------------------------------------------------------ */

const EL = postsOf('eliane');
const HU = postsOf('huguette');

export const C6: React.FC<SceneProps> = ({t, cam, valleyA}) => {
  const ch = CH('c6');
  if (!live(t, ch.start, ch.end + 0.6)) return null;
  const px = (p: P) => toPx(p, cam);
  const dead = prog(t, frac('c6j', 0.22), frac('c6j', 0.22) + 0.9, easeOut);
  const cut = frac('c6f', 0.5);
  const rain = env(t, L('c6k').a - 0.4, L('c6k').b + 0.9, 0.6, 0.6);
  const a1 = env(t, L('c6e').a - 0.2, L('c6k').a + 0.4, 0.5, 0.5);
  const ranges = env(t, L('c6i').a, ch.end + 0.4, 0.6, 0.5);
  const centreFill = prog(t, frac('c6i', 0.4), frac('c6i', 0.4) + 1.2, easeOut);

  // parachute drops: [start, target, ours?]
  const drops: {t0: number; to: P; ours: boolean}[] = [];
  for (let i = 0; i < 7; i++) drops.push({t0: frac('c6j', 0.62) + i * 0.32, to: {x: -0.35 + (rand(i + 30) - 0.5) * 1.6, y: 0.2 + (rand(i + 60) - 0.5) * 1.6}, ours: false});
  for (let i = 0; i < 15; i++) {
    const ours = i % 3 === 1;
    const th = rand(i + 90) * Math.PI * 2;
    const rr = ours ? 2.5 + rand(i + 120) * 0.9 : rand(i + 150) * 1.5;
    drops.push({t0: L('c6g').a + 0.2 + i * 0.28, to: {x: CENTRE.x + Math.cos(th) * rr, y: CENTRE.y + Math.sin(th) * rr}, ours});
  }
  const counter = Array.from({length: 30}, (_, j) => {
    const th = Math.PI * (0.62 + rand(j + 400) * 0.75);
    return {t0: frac('c6e', 0.5) + j * 0.085, from: {x: EL[1].x + Math.cos(th) * 0.55, y: EL[1].y + Math.sin(th) * 0.45}};
  });

  return (
    <>
      <Svg opacity={valleyA}>
        {/* the airfield is dead */}
        {dead > 0.001
          ? [0.25, 0.62, 1.0].map((f, i) => {
              const q = px({x: STRIP.x + STRIP.w / 2, y: STRIP.y + STRIP.h * f});
              const k = prog(t, frac('c6j', 0.22) + i * 0.2, frac('c6j', 0.22) + i * 0.2 + 0.4, easeOut);
              const s = Math.max(8, cam.s * 0.1) * k;
              return (
                <g key={i} opacity={env(t, frac('c6j', 0.22), ch.end + 0.4, 0.2, 0.5)}>
                  <line x1={q.x - s} y1={q.y - s} x2={q.x + s} y2={q.y + s} stroke={C.red} strokeWidth={3.4} strokeLinecap="round" />
                  <line x1={q.x - s} y1={q.y + s} x2={q.x + s} y2={q.y - s} stroke={C.red} strokeWidth={3.4} strokeLinecap="round" />
                </g>
              );
            })
          : null}
        <MapLabel
          x={px({x: STRIP.x + STRIP.w, y: STRIP.y + STRIP.h * 0.62}).x + 26}
          y={px({x: STRIP.x, y: STRIP.y + STRIP.h * 0.62}).y + 6}
          text="27.3 · SÂN BAY TÊ LIỆT"
          size={17}
          color={C.redHi}
          opacity={env(t, frac('c6j', 0.4), L('c6a').a + 0.2)}
        />
        {drops.map((d, i) => {
          const tau = t - d.t0;
          if (tau < 0 || tau > 3.6) return null;
          const fall = Math.min(1, tau / 2.8);
          const q = px(d.to);
          const y = q.y - (1 - easeOut(fall)) * 260;
          const x = q.x + Math.sin(tau * 2.2 + i) * 10 * (1 - fall);
          const landed = fall >= 1;
          const o = Math.min(1, tau * 3) * (landed ? 1 - (tau - 2.8) / 0.8 : 1);
          return <Parachute key={i} x={x} y={y} size={landed ? 12 : 16} color={landed && d.ours ? C.redHi : C.fr} opacity={o} />;
        })}
        {/* the eastern hills, 30.3 */}
        {[
          [{x: 3.0, y: 1.35}, {x: 1.5, y: 0.98}],
          [{x: 2.45, y: 1.95}, {x: 1.32, y: 1.18}],
          [{x: 3.1, y: 0.35}, {x: 1.18, y: 0.08}],
          [{x: 2.9, y: -0.65}, {x: 1.02, y: -0.4}],
          [{x: 2.6, y: -1.5}, {x: 1.26, y: -0.78}],
        ].map(([f, to], i) => (
          <Arrow
            key={i}
            id={`e${i}`}
            from={px(f)}
            to={px(to)}
            k={prog(t, frac('c6c', 0.35) + i * 0.18, frac('c6c', 0.35) + i * 0.18 + 1.0, easeOut)}
            opacity={env(t, frac('c6c', 0.35), L('c6e').a, 0.2, 0.5)}
            width={6}
            head={22}
            bend={i % 2 ? 0.12 : -0.1}
          />
        ))}
        {[
          {p: EL[0], text: 'C1'},
          {p: EL[1], text: 'A1'},
        ].map(({p, text}) => {
          const q = px(p);
          return <MapLabel key={text} x={q.x + 18} y={q.y + 7} text={text} size={22} color={C.cream} opacity={env(t, L('c6c').a + 0.4, L('c6k').b + 0.6)} />;
        })}
        {/* A1: thirty counter-attacks */}
        {a1 > 0.001 ? (
          <g opacity={a1}>
            <circle cx={px(EL[1]).x} cy={px(EL[1]).y} r={cam.s * 0.2} fill="none" stroke={C.cream} strokeWidth={1.6} strokeDasharray="5 6" />
            {counter.map((c, j) => {
              const tau = t - c.t0;
              if (tau < 0 || tau > 1.0) return null;
              const go = prog(tau, 0, 0.42, easeOut);
              const back = prog(tau, 0.45, 1.0, easeIn);
              const to = px({x: lerp(c.from.x, EL[1].x, 0.82), y: lerp(c.from.y, EL[1].y, 0.82)});
              return (
                <g key={j}>
                  <Arrow id={`ca${j}`} from={px(c.from)} to={to} k={go} color={C.fr} width={3.4} head={14} bend={0.06} opacity={1 - back} />
                  <Flash x={to.x} y={to.y} tau={tau - 0.42} r={14} />
                </g>
              );
            })}
          </g>
        ) : null}
        {/* 16.4: the airfield cut in two */}
        {t > cut - 0.05 ? (
          <g opacity={env(t, cut - 0.05, ch.end + 0.4, 0.15, 0.5)}>
            <Flash x={px(AIR_CUT).x} y={px(AIR_CUT).y} tau={t - cut} r={44} />
            <line
              x1={px({x: STRIP.x - 0.12, y: AIR_CUT.y}).x}
              y1={px(AIR_CUT).y}
              x2={px({x: STRIP.x + STRIP.w + 0.12, y: AIR_CUT.y}).x}
              y2={px(AIR_CUT).y}
              stroke={C.redHi}
              strokeWidth={5}
              strokeLinecap="round"
            />
          </g>
        ) : null}
        <MapLabel x={px({x: 0.25, y: AIR_CUT.y}).x + 12} y={px(AIR_CUT).y - 16} text="16.4 · SÂN BAY BỊ CẮT ĐÔI" size={17} color={C.redHi} opacity={env(t, cut + 0.3, L('c6g').a)} />
        <MapLabel x={px(HU[2]).x - 22} y={px(HU[2]).y - 16} text="CỨ ĐIỂM 206 · 22.4" size={17} color={C.redHi} anchor="end" opacity={env(t, frac('c6l', 0.6), L('c6g').a + 0.4)} />
        <MapLabel x={px({x: CENTRE.x, y: CENTRE.y + RING.r1 * 1.12}).x} y={px({x: CENTRE.x, y: CENTRE.y + RING.r1 * 1.12}).y - 14} text="VÒNG VÂY" size={18} color={C.redHi} anchor="middle" opacity={env(t, frac('c6b', 0.5), L('c6c').a)} />
        {/* snipers on every line */}
        {Array.from({length: 14}, (_, i) => {
          const th = (i / 14) * Math.PI * 2 + 0.2;
          const p = {x: CENTRE.x + Math.cos(th) * RING.r1 * 1.0, y: CENTRE.y + Math.sin(th) * RING.r1 * 0.92};
          const q = px(p);
          const k = prog(t, frac('c6h', 0.15) + i * 0.1, frac('c6h', 0.15) + i * 0.1 + 0.35, easeOut);
          return <Crosshair key={i} x={q.x} y={q.y} r={9} k={k * env(t, L('c6h').a, ch.end + 0.4, 0.1, 0.5)} />;
        })}
        {/* by the end of April, everything in range */}
        {ranges > 0.001 ? (
          <g opacity={ranges}>
            <circle cx={px(CENTRE).x} cy={px(CENTRE).y} r={1.9 * cam.s} fill={C.red} opacity={0.14 * centreFill} />
            {GUNS.filter((_, i) => i % 2 === 0).map((g, i) => {
              const q = px(g);
              const r = (Math.hypot(g.x - CENTRE.x, g.y - CENTRE.y) + 0.4) * cam.s;
              const k = prog(t, L('c6i').a + 0.2 + i * 0.12, L('c6i').a + 1.4 + i * 0.12, easeInOut);
              return <circle key={i} cx={q.x} cy={q.y} r={r} fill="none" stroke={C.red} strokeWidth={1.4} opacity={0.55} pathLength={1} strokeDasharray={`${k} 1`} />;
            })}
          </g>
        ) : null}
      </Svg>
      <Rain t={t} o={rain} />
      <Dim o={0.22 * rain} />

      <Callout t={t} a={frac('c6a', 0.12)} b={L('c6b').a + 0.2} x={150} y={300} width={620} kicker="SAU ĐỢT 1" text="Giao thông hào" size={60} note="từ triền đồi tiến dần xuống cánh đồng" scrim />
      <Callout t={t} a={frac('c6d', 0.62)} b={L('c6e').a} x={150} y={300} width={620} kicker="ĐỒI C1 VÀ A1" text="Giành giật từng tấc đất" size={56} scrim />
      <BigNumber t={t} a={frac('c6e', 0.05)} b={L('c6k').a + 0.2} value={39} x={150} y={250} kicker="TRÊN ĐỒI A1" label="ngày đêm" size={140} color={C.redHi} dur={1.0} />
      <BigNumber t={t} a={frac('c6e', 0.5)} b={L('c6k').a + 0.2} value={30} x={150} y={500} label="đợt phản kích bị đánh lui" size={84} dur={2.6} />
      <Callout t={t} a={frac('c6g', 0.1)} b={L('c6g').b + 0.5} x={150} y={280} width={640} kicker="THẢ DÙ TỪ ĐỘ CAO TRÊN 3 KM" text="Khoảng 1/3 số dù rơi vào trận địa của ta" size={46} scrim />
      <Callout t={t} a={frac('c6h', 0.1)} b={L('c6h').b + 0.4} x={150} y={300} width={600} kicker="KHẮP MẶT TRẬN" text="Thi đua bắn tỉa" size={56} scrim />
      <Callout t={t} a={frac('c6i', 0.1)} b={ch.end + 0.3} x={150} y={300} width={640} kicker="CUỐI THÁNG 4.1954" text="Cả khu trung tâm trong tầm bắn" size={56} scrim />
    </>
  );
};

