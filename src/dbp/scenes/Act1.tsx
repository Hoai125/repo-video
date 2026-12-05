import React from 'react';
import {AbsoluteFill} from 'remotion';
import {band, easeIn, easeInOut, easeOut, lerp, prog, rand} from '../../lib';
import {CLUSTERS} from '../posts';
import {COUNTRY_LABELS, PLACE, Place} from '../RegionMap';
import {SceneProps, ValleyLabels} from '../stage';
import {C, F, H, W} from '../theme';
import {CH, L, env, live} from '../tl';
import {Arrow, BigNumber, Callout, DateStamp, Dim, Gun, MapLabel, Parachute, Plane, quad, quadTan, Scrim, Spikes, Svg, Tank, WireRing} from '../ui';
import {toPx} from '../ValleyMap';
import {AIRSTRIPS} from '../geo';

/* ───────────── C0 · title ───────────── */

export const C0: React.FC<SceneProps> = ({t, cam}) => {
  const ch = CH('c0');
  if (!live(t, ch.start, ch.end)) return null;
  const out = prog(t, ch.end - 1.0, ch.end - 0.15, easeIn);
  const ring = prog(t, 0.4, 5.0, easeInOut);
  const c = toPx({x: 0.15, y: 0.55}, cam);
  const r = 2.5 * cam.s;
  const circ = `M ${c.x} ${c.y - r} A ${r} ${r} 0 1 1 ${c.x - 0.01} ${c.y - r}`;
  return (
    <>
      <ValleyLabels cam={cam} alpha={1 - out} />
      <Svg opacity={1 - out}>
        <mask id="c0ring" maskUnits="userSpaceOnUse" x={0} y={0} width={W} height={H}>
          <path d={circ} fill="none" stroke="#fff" strokeWidth={8} pathLength={1} strokeDasharray={`${ring} 2`} />
        </mask>
        <path d={circ} fill="none" stroke={C.red} strokeWidth={3} strokeDasharray="16 11" mask="url(#c0ring)" opacity={0.85} />
      </Svg>
      <AbsoluteFill
        style={{
          opacity: 1 - out,
          background:
            'linear-gradient(90deg, rgba(14,16,14,0.97) 0%, rgba(14,16,14,0.9) 34%, rgba(14,16,14,0.35) 56%, rgba(14,16,14,0) 66%)',
        }}
      />
      <div style={{position: 'absolute', left: 150, top: 300, opacity: 1 - out, transform: `translateY(${-24 * out}px)`}}>
        <div style={{fontFamily: F.mono, fontSize: 20, letterSpacing: '0.24em', color: C.muted}}>CHIẾN DỊCH LỊCH SỬ · 1954</div>
        <div style={{marginTop: 26, fontFamily: F.serif, fontWeight: 700, fontSize: 150, lineHeight: 1.08, letterSpacing: '-0.015em', color: C.cream}}>
          Điện Biên Phủ
        </div>
        <div style={{marginTop: 18, fontFamily: F.serif, fontSize: 54, color: C.creamDim}}>
          56 ngày đêm đi tới <span style={{fontStyle: 'italic', color: C.redHi}}>toàn thắng</span>
        </div>
        <div style={{marginTop: 46, fontFamily: F.mono, fontSize: 22, letterSpacing: '0.18em', color: C.muted}}>13.3.1954 — 7.5.1954</div>
      </div>
      <div style={{position: 'absolute', right: 90, top: 66, fontFamily: F.mono, fontSize: 14, letterSpacing: '0.22em', color: C.muted, opacity: 1 - out}}>
        SƠ ĐỒ MINH HỌA · KHÔNG THEO TỈ LỆ
      </div>
    </>
  );
};

/* ───────────── C1 · background ───────────── */

const DROPS = Array.from({length: 40}, (_, i) => ({
  x: lerp(-1.6, 1.4, rand(i * 3.1)),
  y: lerp(-1.6, 2.2, rand(i * 7.7)),
  at: rand(i * 1.9),
  sway: rand(i * 5.3) * Math.PI * 2,
}));

export const C1: React.FC<SceneProps> = ({t, cam, regionA, valleyA}) => {
  const ch = CH('c1');
  if (!live(t, ch.start, ch.end)) return null;
  const zoomedOut = 1 - band(Math.log(cam.s), Math.log(0.9), Math.log(1.6));
  const north = band(Math.log(cam.s), Math.log(0.9), Math.log(1.6)) * (1 - band(Math.log(cam.s), Math.log(4), Math.log(8)));
  const dbp = toPx(PLACE.dbp, cam);
  const hn = toPx(PLACE.hanoi, cam);
  const lc = toPx(PLACE.laiChau, cam);

  const yearRoll = prog(t, L('c1b').a + 0.2, L('c1b').a + 0.9, easeInOut);
  const libGlow = env(t, L('c1h').a + 0.8, L('c1d').a + 0.2, 0.8, 0.5);
  const dist = prog(t, L('c1e2').a + 1.0, L('c1e2').a + 2.6, easeInOut) * (1 - prog(t, L('c1j2').a + 0.2, L('c1j2').a + 0.8));
  const laiK = prog(t, L('c1j2').a + 0.6, L('c1j2').a + 2.2, easeInOut) * (1 - prog(t, L('c1f').a, L('c1f').a + 0.6));
  const lure = prog(t, L('c1f').a + 0.8, L('c1f').a + 3.0, easeInOut) * (1 - prog(t, ch.end - 0.8, ch.end - 0.1));
  const pulse = 0.5 + 0.5 * Math.sin(t * 4.2);
  const markA = 1 - band(Math.log(cam.s), Math.log(3), Math.log(7));

  const dropStart = L('c1d').a + 1.6;
  const dropSpan = L('c1i').b - dropStart;

  return (
    <>
      {/* country names when the whole of Indochina is on screen */}
      <Svg opacity={zoomedOut * regionA}>
        {COUNTRY_LABELS.map((l) => {
          const q = toPx(l.p, cam);
          return <MapLabel key={l.text} x={q.x} y={q.y} text={l.text} size={l.size} anchor="middle" color={C.muted} />;
        })}
      </Svg>
      <Svg opacity={regionA * markA}>
        {libGlow > 0.001 ? <circle cx={dbp.x} cy={dbp.y} r={34 * cam.s} fill={C.red} opacity={0.16 * libGlow} /> : null}
        <Place p={PLACE.hanoi} cam={cam} label="HÀ NỘI" alpha={1} side="r" />
        <Place p={PLACE.dbp} cam={cam} label="ĐIỆN BIÊN PHỦ" alpha={1} color={C.redHi} side="l" r={6} />
        {/* distance to Hà Nội */}
        {dist > 0.001 ? (
          <g opacity={Math.min(1, dist * 2)}>
            <line x1={dbp.x} y1={dbp.y} x2={lerp(dbp.x, hn.x, dist)} y2={lerp(dbp.y, hn.y, dist)} stroke={C.cream} strokeWidth={2} strokeDasharray="8 7" />
            <MapLabel x={(dbp.x + hn.x) / 2} y={(dbp.y + hn.y) / 2 - 16} text="≈ 300 KM" anchor="middle" size={20} color={C.cream} opacity={band(dist, 0.6, 1)} />
          </g>
        ) : null}
        {/* Lai Châu garrison pulled back to Điện Biên Phủ */}
        {laiK > 0.001 ? (
          <>
            <Place p={PLACE.laiChau} cam={cam} label="LAI CHÂU" alpha={Math.min(1, laiK * 3)} color={C.fr} side="r" />
            <Arrow id="c1lai" from={{x: lc.x - 4, y: lc.y + 10}} to={{x: dbp.x + 2, y: dbp.y - 14}} k={laiK} color={C.fr} width={3.5} head={14} bend={-0.25} />
            <MapLabel x={lc.x + 16} y={lc.y + 30} text="12.1953" size={15} color={C.fr} opacity={band(laiK, 0.5, 1)} />
          </>
        ) : null}
        {/* the French bet: draw the main force into one decisive battle */}
        {lure > 0.001 ? (
          <>
            <circle cx={dbp.x} cy={dbp.y} r={18 + 10 * pulse} fill="none" stroke={C.fr} strokeWidth={2.5} opacity={0.8 * lure} />
            <Arrow id="c1vb" from={toPx(PLACE.vietBac, cam)} to={{x: dbp.x + 26, y: dbp.y - 8}} k={lure} color={C.red} width={5} head={18} bend={0.12} dash="14 9" />
            <Arrow id="c1lk4" from={toPx(PLACE.thanhHoa, cam)} to={{x: dbp.x + 22, y: dbp.y + 16}} k={prog(t, L('c1f').a + 1.2, L('c1f').a + 3.4, easeInOut) * (1 - prog(t, ch.end - 0.8, ch.end - 0.1))} color={C.red} width={5} head={18} bend={-0.18} dash="14 9" />
          </>
        ) : null}
      </Svg>
      {/* Castor: paratroopers drop into the basin */}
      <Svg opacity={valleyA * (1 - prog(t, L('c1e2').a + 0.2, L('c1e2').a + 1.2))}>
        {DROPS.map((d, i) => {
          const t0 = dropStart + d.at * dropSpan * 0.7;
          const f = (t - t0) / 3.2;
          if (f <= 0) return null;
          const g = toPx(d, cam);
          if (f >= 1) return <rect key={i} x={g.x - 3} y={g.y - 3} width={6} height={6} fill={C.fr} opacity={0.8} />;
          const y = g.y - (1 - f) * 190;
          const x = g.x + Math.sin(f * 6 + d.sway) * 8 * (1 - f);
          return <Parachute key={i} x={x} y={y} size={13} opacity={Math.min(1, f * 4)} />;
        })}
      </Svg>
      <ValleyLabels cam={cam} alpha={valleyA * env(t, L('c1d').a + 1, L('c1e2').a + 0.8)} river={false} />

      {/* 1946 → 1953 */}
      <div style={{position: 'absolute', left: 1240, top: 300, opacity: env(t, L('c1a').a, L('c1c').a + 0.1, 0.5, 0.4), isolation: 'isolate'}}>
        <Scrim />
        <div style={{fontFamily: F.mono, fontSize: 19, letterSpacing: '0.24em', color: 'rgba(236,228,208,0.62)'}}>KHÁNG CHIẾN CHỐNG PHÁP</div>
        <div style={{marginTop: 10, fontFamily: F.mono, fontWeight: 600, fontSize: 132, lineHeight: 1, color: C.cream}}>
          <span style={{display: 'inline-grid', overflow: 'hidden', verticalAlign: 'bottom'}}>
            <span style={{gridArea: '1 / 1', transform: `translateY(${-yearRoll * 100}%)`, opacity: 1 - yearRoll}}>1946</span>
            <span style={{gridArea: '1 / 1', transform: `translateY(${(1 - yearRoll) * 100}%)`, opacity: yearRoll}}>1953</span>
          </span>
        </div>
        <div style={{marginTop: 14, fontFamily: F.sans, fontSize: 26, color: C.creamDim, opacity: yearRoll}}>Quân Pháp mất dần thế chủ động</div>
      </div>
      <Callout
        t={t}
        a={L('c1c').a + 0.2}
        b={L('c1h').a + 0.2}
        x={1180}
        y={300}
        width={620}
        kicker="5.1953 · KẾ HOẠCH NAVARRE"
        text="Tướng Henri Navarre nhận chức Tổng chỉ huy quân Pháp ở Đông Dương"
        size={44}
        note="Nhiệm vụ: tạo ra thắng lợi quân sự, mở “lối thoát danh dự” cho nước Pháp."
        scrim
      />
      <Callout t={t} a={L('c1h').a + 1.0} b={L('c1d').a + 0.1} x={dbp.x - 40} y={dbp.y + 40} width={520} align="right" kicker="TỪ NĂM 1952" text="Vùng giải phóng của ta" size={38} color={C.redHi} />
      <DateStamp t={t} a={L('c1d').a + 0.4} b={L('c1e2').a + 0.6} date="20.11.1953" time="10:35" note="CASTOR" />
      <Callout t={t} a={L('c1i').a} b={L('c1e2').a + 0.2} x={150} y={300} width={640} kicker="CASTOR · 20 — 22.11.1953" text="Cuộc hành quân nhảy dù lớn nhất kể từ sau Chiến tranh thế giới thứ hai" size={46} />
      <BigNumber t={t} a={L('c1i').b - 0.6} b={L('c1e2').a + 1.6} value={4560} x={150} y={640} label="lính dù Pháp và Việt (tối 22.11)" size={88} color={C.fr} />
      <Callout t={t} a={L('c1f').a + 1.2} b={ch.end - 0.2} x={dbp.x - 60} y={dbp.y + 50} width={600} align="right" kicker="KẾ HOẠCH CỦA PHÁP" text="Nhử chủ lực Việt Nam vào một trận quyết chiến" size={38} />
    </>
  );
};

/** Lights Việt Nam, then Laos, while chapter 1 talks about them (drawn by the film root). */
export const regionGlow = (t: number) => ({
  vn: Math.max(env(t, L('c1a').a + 0.3, L('c1b').b + 0.4, 0.8, 0.6), env(t, L('c9e').a + 0.4, CH('c9').end + 0.8, 1.0, 0.8)) * 0.8,
  lao: env(t, L('c1e2').a + 2.2, L('c1j2').a + 0.4, 0.6, 0.5),
});

/* ───────────── C2 · the fortress ───────────── */

export const SECTORS = [
  {c: {x: -0.65, y: 3.3}, rx: 2.0, ry: 1.45, label: 'PHÂN KHU BẮC', lx: -2.7, ly: 4.95, anchor: 'start' as const},
  {c: {x: 0.3, y: 0.45}, rx: 3.0, ry: 2.35, label: 'PHÂN KHU TRUNG TÂM', lx: 3.45, ly: -1.2, anchor: 'start' as const},
  {c: {x: -0.15, y: -5.6}, rx: 1.4, ry: 0.9, label: 'PHÂN KHU NAM · HỒNG CÚM', lx: 1.45, ly: -5.4, anchor: 'start' as const},
];

const GUNS_MT = [{x: -0.18, y: 0.12}, {x: 0.05, y: 0.18}, {x: -0.22, y: -0.12}, {x: 0.02, y: -0.2}];
const GUNS_HC = [{x: -0.45, y: -5.5}, {x: -0.25, y: -5.7}];
const TANKS = [{x: -0.28, y: 0.24}, {x: 0.3, y: 0.22}, {x: -0.3, y: -0.3}, {x: 0.28, y: -0.28}];

export const C2: React.FC<SceneProps> = ({t, cam, valleyA, regionA}) => {
  const ch = CH('c2');
  if (!live(t, ch.start, ch.end)) return null;
  const px = (p: {x: number; y: number}) => toPx(p, cam);
  const lineFrac = (id: string, f: number) => L(id).a + (L(id).b - L(id).a) * f;

  const dims = env(t, L('c2a').a + 0.3, L('c2b').a + 0.2, 0.9, 0.5);
  const sectors = env(t, lineFrac('c2b', 0.45), L('c2h').a + 0.2, 0.8, 0.5);
  const hq = env(t, L('c2h').a + 1.0, L('c2c').a, 0.6, 0.4);
  const def = env(t, L('c2c').a + 0.3, L('c2f').a - 0.2, 0.6, 0.5);
  const spikes = prog(t, L('c2d').a + 0.4, L('c2d').a + 2.0, easeOut) * (1 - prog(t, L('c2f').a - 0.7, L('c2f').a - 0.2));
  const numbers = env(t, L('c2e2').a, L('c2f').a, 0.5, 0.4);
  const air = env(t, L('c2f').a + 1.2, L('c2g').a + 0.2, 0.6, 0.5);
  const cutAt = lineFrac('c2f', 0.4);

  const g = px({x: 4.1, y: 9.4});
  const g2 = px({x: 4.1, y: -10.6});
  const h1 = px({x: -3.0, y: -8.2});
  const h2 = px({x: 3.0, y: -8.2});

  const hqP = px({x: 0, y: 0});
  const strip = AIRSTRIPS[0];
  const corner = px({x: strip.x + strip.w, y: strip.y});
  const bridge = px({x: 0.21, y: 0.05});

  const dbp = toPx(PLACE.dbp, cam);
  const routes = [
    {from: toPx(PLACE.hanoi, cam), label: 'GIA LÂM · HÀ NỘI', p: PLACE.hanoi, side: 'r' as const},
    {from: toPx(PLACE.haiPhong, cam), label: 'CÁT BI · HẢI PHÒNG', p: PLACE.haiPhong, side: 'b' as const},
  ];
  const tg = toPx(PLACE.tuanGiao, cam);

  return (
    <>
      <ValleyLabels cam={cam} alpha={valleyA * (1 - hq) * (1 - numbers * 0.6)} />
      <Svg opacity={valleyA}>
        {/* 20 km × 6 km */}
        {dims > 0.001 ? (
          <g opacity={dims}>
            <line x1={g.x} y1={g.y} x2={g2.x} y2={g2.y} stroke={C.cream} strokeWidth={2} />
            <line x1={g.x - 10} y1={g.y} x2={g.x + 10} y2={g.y} stroke={C.cream} strokeWidth={2} />
            <line x1={g2.x - 10} y1={g2.y} x2={g2.x + 10} y2={g2.y} stroke={C.cream} strokeWidth={2} />
            <MapLabel x={g.x + 18} y={(g.y + g2.y) / 2} text="≈ 20 KM" size={22} color={C.cream} />
            <line x1={h1.x} y1={h1.y} x2={h2.x} y2={h2.y} stroke={C.cream} strokeWidth={2} />
            <line x1={h1.x} y1={h1.y - 10} x2={h1.x} y2={h1.y + 10} stroke={C.cream} strokeWidth={2} />
            <line x1={h2.x} y1={h2.y - 10} x2={h2.x} y2={h2.y + 10} stroke={C.cream} strokeWidth={2} />
            <MapLabel x={(h1.x + h2.x) / 2} y={h1.y - 16} text="≈ 6 KM" size={22} color={C.cream} anchor="middle" />
          </g>
        ) : null}
        {/* three sectors */}
        {sectors > 0.001
          ? SECTORS.map((s, i) => {
              const c = px(s.c);
              const k = prog(t, lineFrac('c2b', 0.45) + i * 0.5, lineFrac('c2b', 0.45) + i * 0.5 + 0.8, easeOut);
              const l = px({x: s.lx, y: s.ly});
              return (
                <g key={s.label} opacity={sectors * k}>
                  <ellipse cx={c.x} cy={c.y} rx={s.rx * cam.s} ry={s.ry * cam.s} fill="rgba(143,164,180,0.05)" stroke={C.fr} strokeWidth={2} strokeDasharray="10 8" />
                  <MapLabel x={l.x} y={l.y} text={s.label} size={20} color={C.fr} anchor={s.anchor} />
                </g>
              );
            })
          : null}
        {/* command post close-up */}
        {hq > 0.001 ? (
          <g opacity={hq}>
            <line x1={hqP.x} y1={hqP.y} x2={corner.x} y2={corner.y} stroke={C.cream} strokeWidth={2} strokeDasharray="6 6" />
            <MapLabel x={(hqP.x + corner.x) / 2 - 14} y={(hqP.y + corner.y) / 2} text="300 M" size={20} color={C.cream} anchor="end" />
            <line x1={hqP.x} y1={hqP.y} x2={bridge.x} y2={bridge.y} stroke={C.cream} strokeWidth={2} strokeDasharray="6 6" />
            <line x1={bridge.x - 12} y1={bridge.y - 18} x2={bridge.x + 12} y2={bridge.y - 18} stroke={C.cream} strokeWidth={3} />
            <line x1={bridge.x - 12} y1={bridge.y + 18} x2={bridge.x + 12} y2={bridge.y + 18} stroke={C.cream} strokeWidth={3} />
            <MapLabel x={bridge.x + 22} y={bridge.y + 40} text="CẦU MƯỜNG THANH · 200 M" size={18} color={C.cream} />
            <MapLabel x={hqP.x - 22} y={hqP.y + 44} text="HẦM CHỈ HUY DE CASTRIES" size={20} color={C.cream} anchor="end" />
            <MapLabel x={corner.x - 40} y={px({x: 0, y: 1.0}).y} text="SÂN BAY MƯỜNG THANH" size={18} color={C.creamDim} anchor="end" />
          </g>
        ) : null}
        {/* defences: guns, tanks, wire, mines */}
        {def > 0.001 ? (
          <g opacity={def}>
            {Object.values(CLUSTERS).map((c, i) => {
              const q = px(c);
              return (
                <g key={i}>
                  <WireRing cx={q.x} cy={q.y} r={c.r * cam.s} k={prog(t, lineFrac('c2c', 0.5) + i * 0.08, lineFrac('c2c', 0.5) + i * 0.08 + 0.9, easeOut)} />
                  <Spikes cx={q.x} cy={q.y} r={c.r * cam.s + 4} k={spikes} n={Math.round(10 + c.r * 14)} len={12} />
                </g>
              );
            })}
            {[...GUNS_MT, ...GUNS_HC].map((p, i) => {
              const q = px(p);
              const k = prog(t, lineFrac('c2c', 0.2) + i * 0.06, lineFrac('c2c', 0.2) + i * 0.06 + 0.4, easeOut);
              return <Gun key={i} x={q.x} y={q.y} size={10} color={C.fr} opacity={k} angle={i % 2 ? -150 : -30} />;
            })}
            {TANKS.map((p, i) => {
              const q = px(p);
              const k = prog(t, lineFrac('c2c', 0.3) + i * 0.06, lineFrac('c2c', 0.3) + i * 0.06 + 0.4, easeOut);
              return <Tank key={i} x={q.x} y={q.y} size={8} opacity={k} />;
            })}
            {AIRSTRIPS.map((a) => {
              const p0 = px({x: a.x, y: a.y + a.h});
              const p1 = px({x: a.x + a.w, y: a.y});
              return <rect key={a.name} x={p0.x - 4} y={p0.y - 4} width={p1.x - p0.x + 8} height={p1.y - p0.y + 8} fill="none" stroke={C.cream} strokeWidth={2.5} opacity={prog(t, L('c2c').a + 0.2, L('c2c').a + 0.8)} />;
            })}
          </g>
        ) : null}
      </Svg>
      {def > 0.001 ? (
        <>
          <Callout t={t} a={L('c2c').a + 0.3} b={L('c2d').a} x={1330} y={260} width={480} kicker="PHÒNG THỦ" text="Pháo binh, xe tăng, dây thép gai, bãi mìn" size={40} />
          <Callout t={t} a={L('c2d').a + 0.2} b={L('c2e2').a + 0.05} x={1330} y={260} width={500} kicker="RÚT KINH NGHIỆM TỪ NÀ SẢN" text="Thế phòng ngự “con nhím”" size={46} />
        </>
      ) : null}
      {/* 16,200 men */}
      <Dim o={0.45 * numbers} />
      <BigNumber t={t} a={L('c2e2').a + 0.1} b={L('c2f').a} value={16200} x={1260} y={250} label="quân Pháp ở Điện Biên Phủ" size={120} />
      <BigNumber t={t} a={L('c2e2').a + 1.6} b={L('c2f').a} value={17} x={1260} y={480} label="tiểu đoàn bộ binh" size={84} color={C.fr} dur={0.8} />
      {numbers > 0.001 ? (
        <div style={{position: 'absolute', left: 1260, top: 650, opacity: env(t, L('c2e2').a + 3.4, L('c2f').a, 0.5, 0.4)}}>
          <div style={{display: 'flex', gap: 5, width: 520, flexWrap: 'wrap'}}>
            {Array.from({length: 44}, (_, i) => (
              <div
                key={i}
                style={{
                  width: 18,
                  height: 26,
                  background: i < 17 ? C.fr : 'transparent',
                  border: `2px solid ${i < 17 ? C.fr : C.faint}`,
                  opacity: prog(t, L('c2e2').a + 3.4 + i * 0.03, L('c2e2').a + 3.7 + i * 0.03),
                }}
              />
            ))}
          </div>
          <div style={{marginTop: 12, fontFamily: F.sans, fontSize: 24, color: C.creamDim}}>17/44 tiểu đoàn cơ động của Pháp ở Bắc Bộ</div>
        </div>
      ) : null}
      {/* supplied only by air */}
      <Svg opacity={regionA * air}>
        {routes.map((r, i) => {
          const k = prog(t, L('c2f').a + 1.9 + i * 0.35, L('c2f').a + 3.2 + i * 0.35, easeInOut);
          const bend = 0.2 + i * 0.06;
          const dx = dbp.x - r.from.x;
          const dy = dbp.y - r.from.y;
          const cp = {x: (r.from.x + dbp.x) / 2 - dy * bend, y: (r.from.y + dbp.y) / 2 + dx * bend};
          const u = ((t - L('c2f').a) * 0.2 + i * 0.45) % 1;
          const P = quad(r.from, cp, dbp, u);
          const T = quadTan(r.from, cp, dbp, u);
          return (
            <g key={r.label}>
              <Arrow id={`air-${i}`} from={r.from} to={{x: dbp.x - (dx / Math.hypot(dx, dy)) * 12, y: dbp.y - (dy / Math.hypot(dx, dy)) * 12}} k={k} bend={bend} color={C.fr} width={2.4} head={16} dash="10 9" />
              <Place p={r.p} cam={cam} label={r.label} alpha={1} color={C.fr} side={r.side} />
              {k > 0.99 ? <Plane x={P.x} y={P.y} angle={(Math.atan2(T.y, T.x) * 180) / Math.PI} size={14} opacity={Math.min(1, u * 8, (1 - u) * 8)} /> : null}
            </g>
          );
        })}
        <Place p={PLACE.dbp} cam={cam} label="ĐIỆN BIÊN PHỦ" alpha={1} color={C.fr} side="l" r={6} />
        <line x1={tg.x} y1={tg.y} x2={dbp.x} y2={dbp.y} stroke={C.road} strokeWidth={2.5} />
        {[0.4, 0.62].map((f) => {
          const x = lerp(tg.x, dbp.x, f);
          const y = lerp(tg.y, dbp.y, f);
          const k = prog(t, cutAt + (f > 0.5 ? 0.25 : 0), cutAt + (f > 0.5 ? 0.25 : 0) + 0.3, easeOut);
          return <line key={f} x1={x - 8 * k} y1={y + 9 * k} x2={x + 8 * k} y2={y - 9 * k} stroke={C.red} strokeWidth={4} strokeLinecap="round" opacity={k} />;
        })}
        <MapLabel x={tg.x + 14} y={tg.y - 12} text="TUẦN GIÁO" size={15} />
      </Svg>
      <Callout t={t} a={lineFrac('c2f', 0.5)} b={L('c2g').a} x={150} y={720} width={980} kicker="CẦU HÀNG KHÔNG" text="Mọi tiếp tế đều phải đi bằng đường không" size={40} />
      <Callout t={t} a={L('c2g').a + 0.9} b={ch.end - 0.1} x={150} y={330} width={720} kicker="NIỀM TIN CỦA BỘ CHỈ HUY PHÁP" text="“Pháo đài không thể công phá”" size={70} italic />
    </>
  );
};

export const postsGlow = (t: number) => env(t, L('c2g').a + 0.4, CH('c2').end + 0.2, 0.8, 0.6) + 0.6 * env(t, L('c3f').a + 0.2, L('c3g').a + 1.0, 0.6, 0.6);

/* ───────────── C3 · the hardest decision ───────────── */

const GUN_SITES = [{x: 3.4, y: 2.7}, {x: 3.8, y: 1.9}, {x: 4.1, y: 1.1}, {x: 3.0, y: 3.3}, {x: 2.6, y: 3.9}, {x: 4.3, y: 0.3}];
const STEPS = Array.from({length: 14}, (_, i) => i / 13);

export const C3: React.FC<SceneProps> = ({t, cam, valleyA}) => {
  const ch = CH('c3');
  if (!live(t, ch.start, ch.end)) return null;
  const px = (p: {x: number; y: number}) => toPx(p, cam);
  const lineFrac = (id: string, f: number) => L(id).a + (L(id).b - L(id).a) * f;
  const paper = Math.max(env(t, ch.start + ch.lead - 0.6, L('c3d2').a - 0.3, 0.6, 0.6), env(t, L('c3h').a - 0.2, ch.end + 0.5, 0.8, 0.4));

  const gunsIn = prog(t, lineFrac('c3d2', 0.3), lineFrac('c3d2', 0.3) + 1.2, easeOut);
  const retreat = prog(t, L('c3j').a + 0.4, L('c3j').b + 1.0, easeInOut);
  const fast = prog(t, lineFrac('c3d2', 0.55), lineFrac('c3d2', 0.55) + 0.8, easeOut);
  const broken = prog(t, lineFrac('c3g', 0.35), lineFrac('c3g', 0.35) + 0.9, easeIn);
  const steady = lineFrac('c3g', 0.7);
  const from = px({x: 4.6, y: 2.6});
  const to = px({x: 0.35, y: 0.3});

  return (
    <>
      <Svg opacity={valleyA * (1 - paper)}>
        {GUN_SITES.map((g, i) => {
          const away = {x: g.x + 1.6 * retreat, y: g.y + 0.9 * retreat};
          const q = px(away);
          return <Gun key={i} x={q.x} y={q.y} size={13} opacity={gunsIn * (1 - 0.55 * retreat) * prog(t, lineFrac('c3d2', 0.3) + i * 0.1, lineFrac('c3d2', 0.3) + i * 0.1 + 0.4)} angle={-160} />;
        })}
        <Arrow id="c3fast" from={from} to={to} k={fast} width={9} head={30} bend={0.08} opacity={1 - broken} dash={broken > 0.01 ? `${30 * (1 - broken) + 4} ${6 + 40 * broken}` : undefined} />
        {STEPS.map((f, i) => {
          const k = prog(t, steady + i * 0.32, steady + i * 0.32 + 0.3, easeOut);
          if (k <= 0) return null;
          const at = {x: lerp(from.x, to.x, 0.06 + f * 0.8), y: lerp(from.y, to.y, 0.06 + f * 0.8)};
          const ang = (Math.atan2(to.y - from.y, to.x - from.x) * 180) / Math.PI;
          return (
            <path
              key={i}
              d="M -9 -11 L 3 0 L -9 11"
              transform={`translate(${at.x} ${at.y}) rotate(${ang}) scale(${0.6 + 0.4 * k})`}
              fill="none"
              stroke={C.red}
              strokeWidth={5}
              strokeLinecap="round"
              strokeLinejoin="round"
              opacity={k}
            />
          );
        })}
        {Object.values(CLUSTERS).map((c, i) => {
          const q = px(c);
          const w = env(t, L('c3f').a, L('c3g').a + 1.0, 0.6, 0.6);
          return w > 0.001 ? <WireRing key={i} cx={q.x} cy={q.y} r={c.r * cam.s} width={1.6 + 2 * w} opacity={0.5 + 0.5 * w} /> : null;
        })}
      </Svg>
      <Dim o={0.72 * paper} />

      {/* the decision cards */}
      <Callout t={t} a={L('c3a').a + 0.2} b={L('c3c').a} x={150} y={240} width={1150} kicker="6.12.1953" kickerSize={36} kickerColor={C.cream} text="Bộ Chính trị quyết định mở chiến dịch Điện Biên Phủ" size={56} />
      <Callout t={t} a={L('c3b').a + 0.1} b={L('c3c').a} x={150} y={520} width={1100} kicker="CHỈ HUY TRƯỞNG · BÍ THƯ ĐẢNG ỦY MẶT TRẬN" text="Đại tướng Võ Nguyên Giáp" size={56} />
      <Callout t={t} a={L('c3c').a + 0.3} b={L('c3d2').a - 0.2} x={W / 2} y={360} width={1300} align="center" kicker="CHỦ TỊCH HỒ CHÍ MINH CĂN DẶN" text="“Chắc thắng mới đánh, không chắc thắng không đánh”" size={68} italic />

      <Callout t={t} a={lineFrac('c3d2', 0.45)} b={L('c3e').a + 0.2} x={150} y={300} width={640} kicker="THẨM PÚA · 14.1.1954" kickerSize={28} kickerColor={C.cream} text="Đánh nhanh, giải quyết nhanh" size={56} color={C.redHi} />
      <DateStamp t={t} a={L('c3e').a + 0.2} b={L('c3f').b + 0.2} date="25.1.1954" date2="26.1.1954" rollAt={lineFrac('c3e', 0.42)} time="17:00" note="GIỜ NỔ SÚNG" />
      <Callout t={t} a={L('c3f').a + 0.3} b={L('c3g').a + 0.4} x={1290} y={300} width={520} kicker="CUỐI THÁNG 1.1954" text="Quân Pháp đã tăng lên 12 tiểu đoàn bộ binh" size={42} color={C.cream} />
      <DateStamp t={t} a={L('c3g').a + 0.2} b={L('c3j').b + 0.6} date="26.1.1954" note="QUYẾT ĐỊNH" />
      <Callout t={t} a={steady} b={L('c3h').a - 0.1} x={150} y={300} width={640} kicker="PHƯƠNG CHÂM MỚI" text="Đánh chắc, tiến chắc" size={64} color={C.redHi} />
      <Callout t={t} a={L('c3j').a + 0.3} b={L('c3h').a - 0.1} x={150} y={470} width={640} text="Kéo pháo ra, chuẩn bị lại từ đầu" size={34} color={C.creamDim} serif={false} />

      <Callout t={t} a={L('c3h').a + 0.2} b={ch.end - 0.15} x={W / 2} y={380} width={1300} align="center" kicker="ĐẠI TƯỚNG VÕ NGUYÊN GIÁP" text="Quyết định khó khăn nhất trong cuộc đời cầm quân" size={72} />
    </>
  );
};

