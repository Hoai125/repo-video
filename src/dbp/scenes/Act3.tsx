import React from 'react';
import {AbsoluteFill} from 'remotion';
import {clamp01, easeIn, easeInOut, easeOut, lerp, prog, rand} from '../../lib';
import {ALBATROS, GUNS, PARALLEL_17, WHITE_FLAGS, frac, takenAt} from '../campaign';
import {BLAST_AT, FLAG_AT} from '../beats';
import {Flash, Shell, XY, along, crSample, cumLen, head, polyD} from '../kit';
import {POSTS} from '../posts';
import {SceneProps} from '../stage';
import {C, F, H, W} from '../theme';
import {CH, L, env, live} from '../tl';
import {Arrow, BigNumber, Callout, DateStamp, Dim, MapLabel, Parachute, Svg} from '../ui';
import {Cam, toPx} from '../ValleyMap';

type P = {x: number; y: number};
const postsOf = (cluster: string) => POSTS.filter((p) => p.cluster === cluster);
const post = (cluster: string, i: number) => POSTS.find((p) => p.cluster === cluster && p.i === i)!;
const EL = postsOf('eliane');
const HQ = post('center', 0);
const P507 = post('center', 2);
const BRIDGE: P = {x: 0.21, y: 0.05};
const BLAST = BLAST_AT;

/** Screen shake after the A1 charge goes off (px). */
export const shakeAt = (t: number) => {
  const tau = t - BLAST;
  if (tau < 0 || tau > 1.6) return {x: 0, y: 0};
  const a = 16 * Math.exp(-tau * 3.2);
  return {x: a * Math.sin(tau * 61), y: a * 0.7 * Math.sin(tau * 47 + 1.3)};
};

const WhiteFlag: React.FC<{x: number; y: number; k: number; t: number; size?: number}> = ({x, y, k, t, size = 18}) => {
  if (k <= 0.001) return null;
  const s = size * (0.4 + 0.6 * k);
  const w = Math.sin(t * 6 + x * 0.05) * s * 0.08;
  return (
    <g opacity={Math.min(1, k * 2)}>
      <line x1={x} y1={y} x2={x} y2={y - s * 1.9} stroke={C.cream} strokeWidth={2} />
      <path d={`M ${x} ${y - s * 1.9} Q ${x + s * 0.5} ${y - s * 1.9 - w} ${x + s * 1.1} ${y - s * 1.75} L ${x + s * 1.1} ${y - s * 1.05} Q ${x + s * 0.5} ${y - s * 1.2 + w} ${x} ${y - s * 1.15} Z`} fill={C.cream} />
    </g>
  );
};

const star = (cx: number, cy: number, r: number) => {
  const pts: string[] = [];
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const rr = i % 2 ? r * 0.382 : r;
    pts.push(`${(cx + Math.cos(a) * rr).toFixed(1)},${(cy + Math.sin(a) * rr).toFixed(1)}`);
  }
  return pts.join(' ');
};

/** The "Quyết chiến Quyết thắng" flag, raised on the command bunker: unfurls with a spring, then waves. */
const HeroFlag: React.FC<{t: number; x: number; y: number; t0: number; o: number}> = ({t, x, y, t0, o}) => {
  if (o <= 0.001 || t < t0) return null;
  const tau = t - t0;
  const rise = easeOut(clamp01(tau / 0.9));
  // underdamped spring for the unfurl: the one elastic accent of the film
  const u = tau - 0.5;
  const unfurl = u <= 0 ? 0 : 1 - Math.exp(-u * 4.2) * Math.cos(u * 9.5);
  const poleH = 540 * rise;
  const top = y - poleH;
  const FW = 560 * clamp01(unfurl);
  const FH = 370;
  const N = 24;
  const wave = (f: number) => Math.sin(f * 5.2 - t * 5.4) * 18 * f + Math.sin(f * 9 - t * 7.8) * 5 * f;
  const topEdge: string[] = [];
  const botEdge: string[] = [];
  for (let i = 0; i <= N; i++) {
    const f = i / N;
    const xx = x + FW * f;
    topEdge.push(`${xx.toFixed(1)} ${(top + 8 + wave(f) + f * 14).toFixed(1)}`);
    botEdge.push(`${xx.toFixed(1)} ${(top + 8 + FH + wave(f + 0.06) + f * 26).toFixed(1)}`);
  }
  const shade = (i: number) => {
    const f = (i + 0.5) / N;
    return 0.5 + 0.5 * Math.cos(f * 5.2 - t * 5.4);
  };
  const sf = 0.46;
  const starX = x + FW * sf;
  const starY = top + 8 + FH * 0.56 + wave(sf) + sf * 20;
  const textY = top + 8 + FH * 0.22 + wave(0.5) + 18;
  return (
    <g opacity={o}>
      <line x1={x} y1={y} x2={x} y2={top - 10} stroke={C.cream} strokeWidth={6} strokeLinecap="round" />
      <circle cx={x} cy={top - 12} r={7} fill={C.gold} />
      {FW > 2 ? (
        <g>
          <path d={`M ${topEdge.join(' L ')} L ${botEdge.slice().reverse().join(' L ')} Z`} fill={C.red} />
          {Array.from({length: N}, (_, i) => {
            const f0 = i / N;
            const f1 = (i + 1) / N;
            const d = `M ${x + FW * f0} ${top + 8 + wave(f0) + f0 * 14} L ${x + FW * f1} ${top + 8 + wave(f1) + f1 * 14} L ${x + FW * f1} ${top + 8 + FH + wave(f1 + 0.06) + f1 * 26} L ${x + FW * f0} ${top + 8 + FH + wave(f0 + 0.06) + f0 * 26} Z`;
            return <path key={i} d={d} fill="#000" opacity={0.22 * (1 - shade(i))} />;
          })}
          <polygon points={star(starX, starY, 84 * clamp01(unfurl))} fill={C.gold} />
          <text
            x={x + FW * 0.5}
            y={textY}
            textAnchor="middle"
            fontFamily={F.serif}
            fontWeight={700}
            fontSize={29 * clamp01(unfurl)}
            letterSpacing="0.02em"
            fill={C.gold}
          >
            QUYẾT CHIẾN · QUYẾT THẮNG
          </text>
        </g>
      ) : null}
    </g>
  );
};

/* ------------------------------------------------------------------ */
/* Chapter 7 — the third wave                                          */
/* ------------------------------------------------------------------ */

// Cross-section of hill A1 (screen px): the French bunker on top, the tunnel dug in from the east.
const HILL: XY[] = crSample(
  [
    [120, 820],
    [420, 800],
    [640, 700],
    [800, 520],
    [930, 430],
    [1060, 420],
    [1180, 470],
    [1330, 620],
    [1500, 760],
    [1800, 800],
  ],
  14,
);
const TUNNEL: XY[] = [
  [1500, 775],
  [1380, 690],
  [1240, 640],
  [1110, 610],
  [1010, 600],
];

export const C7: React.FC<SceneProps> = ({t, cam, valleyA}) => {
  const ch = CH('c7');
  if (!live(t, ch.start, ch.end + 0.6)) return null;
  const px = (p: P) => toPx(p, cam);
  const centre = postsOf('center').concat(postsOf('huguette'), postsOf('claudine'), postsOf('lily'));

  const shells: {g: P; to: P; t0: number}[] = [];
  for (let i = 0; i < 36; i++) {
    const g = GUNS[(i * 5) % GUNS.length];
    const tgt = centre[(i * 7) % centre.length];
    shells.push({g, to: {x: tgt.x + (rand(i + 50) - 0.5) * 0.2, y: tgt.y + (rand(i + 70) - 0.5) * 0.2}, t0: L('c7a').a + 0.3 + i * 0.09});
  }
  const lastTwo = env(t, frac('c7b', 0.55), L('c7c').a + 0.3, 0.4, 0.5);
  const albatros = env(t, L('c7c').a + 0.2, L('c7m').b + 0.4, 0.4, 0.5);
  const albK = prog(t, frac('c7c', 0.3), frac('c7c', 0.3) + 1.6, easeInOut);
  const xsec = env(t, L('c7d').a - 0.3, L('c7e').b + 0.6, 0.5, 0.45);
  const dig = prog(t, frac('c7d', 0.15), L('c7d').b + 0.2, easeInOut);
  const charge = prog(t, L('c7e').a + 0.1, L('c7e').a + 0.6, easeOut);
  const rockets = env(t, L('c7f2').a + 0.3, L('c7f2').b + 0.6, 0.3, 0.5);
  const blastTau = t - BLAST;
  const assault = prog(t, BLAST + 0.9, BLAST + 2.6, easeOut);
  const assaultO = env(t, BLAST + 0.9, L('c7h').a + 0.5, 0.3, 0.5);
  const tunAcc = cumLen(TUNNEL);

  return (
    <>
      <Svg opacity={valleyA}>
        {shells.map((s, i) => (
          <Shell key={i} from={px(s.g)} to={px(s.to)} t0={s.t0} t={t} r={Math.max(10, Math.min(22, cam.s * 0.2))} />
        ))}
        {lastTwo > 0.001
          ? [
              {p: EL[1], label: 'A1'},
              {p: EL[2], label: 'C2'},
            ].map(({p, label}, i) => {
              const q = px(p);
              const pulse = 0.5 + 0.5 * Math.sin(t * 4 + i);
              return (
                <g key={label} opacity={lastTwo}>
                  <circle cx={q.x} cy={q.y} r={cam.s * 0.16 + 6 * pulse} fill="none" stroke={C.cream} strokeWidth={2} />
                  <MapLabel x={q.x + cam.s * 0.2 + 10} y={q.y + 8} text={label} size={26} color={C.cream} />
                </g>
              );
            })
          : null}
        {albatros > 0.001 ? (
          <g opacity={albatros}>
            {(() => {
              const pts = crSample(ALBATROS.map((p) => [px(p).x, px(p).y] as XY), 12);
              const acc = cumLen(pts);
              const tip = along(pts, acc, albK * acc[acc.length - 1]);
              return (
                <g>
                  <path d={polyD(head(pts, acc, albK))} fill="none" stroke={C.fr} strokeWidth={3} strokeDasharray="12 10" />
                  {albK > 0.05 ? (
                    <path
                      d="M -14 -9 L 2 0 L -14 9"
                      transform={`translate(${tip.x} ${tip.y}) rotate(${tip.ang})`}
                      fill="none"
                      stroke={C.fr}
                      strokeWidth={3}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  ) : null}
                  <MapLabel x={pts[Math.floor(pts.length * 0.5)][0] - 20} y={pts[Math.floor(pts.length * 0.5)][1]} text="ALBATROS" size={20} color={C.fr} anchor="end" opacity={prog(t, frac('c7c', 0.5), frac('c7c', 0.5) + 0.5)} />
                </g>
              );
            })()}
          </g>
        ) : null}
        {/* 3.5: more paratroopers dropped in */}
        {Array.from({length: 10}, (_, i) => {
          const t0 = L('c7m').a + 0.2 + i * 0.22;
          const tau = t - t0;
          if (tau < 0 || tau > 3.2) return null;
          const fall = Math.min(1, tau / 2.6);
          const to = px({x: -0.3 + (rand(i + 210) - 0.5) * 1.2, y: 0.1 + (rand(i + 230) - 0.5) * 1.2});
          return <Parachute key={i} x={to.x + Math.sin(tau * 2 + i) * 8 * (1 - fall)} y={to.y - (1 - easeOut(fall)) * 240} size={16} opacity={Math.min(1, tau * 3) * (fall >= 1 ? 1 - (tau - 2.6) / 0.6 : 1)} />;
        })}
        {/* 6.5: rocket launchers, 72 rounds a salvo */}
        {rockets > 0.001
          ? Array.from({length: 72}, (_, i) => {
              const salvo = Math.floor(i / 36);
              const t0 = L('c7f2').a + 1.2 + salvo * 1.9 + (i % 36) * 0.025;
              const tau = t - t0;
              if (tau < 0 || tau > 1.0) return null;
              const from = px({x: 4.6 + (rand(i + 5) - 0.5) * 1.2, y: -0.5 + (rand(i + 9) - 0.5) * 3.2});
              const to = px({x: -0.3 + (rand(i + 15) - 0.5) * 2.0, y: 0.3 + (rand(i + 19) - 0.5) * 2.2});
              if (tau > 0.4) return <Flash key={i} x={to.x} y={to.y} tau={tau - 0.4} r={12} />;
              const u = tau / 0.4;
              const p = {x: lerp(from.x, to.x, u), y: lerp(from.y, to.y, u)};
              const q = {x: lerp(from.x, to.x, Math.max(0, u - 0.25)), y: lerp(from.y, to.y, Math.max(0, u - 0.25))};
              return <line key={i} x1={q.x} y1={q.y} x2={p.x} y2={p.y} stroke={C.redHi} strokeWidth={2} strokeLinecap="round" opacity={rockets} />;
            })
          : null}
        {/* 20:30: the charge under A1 */}
        {blastTau > -0.05 && blastTau < 2.4 ? (
          <g>
            <circle cx={px(EL[1]).x} cy={px(EL[1]).y} r={cam.s * (0.15 + 1.6 * easeOut(clamp01(blastTau / 1.4)))} fill={C.redHi} opacity={0.55 * (1 - clamp01(blastTau / 1.4))} />
            {[0, 0.18, 0.4].map((d, i) => {
              const tau = blastTau - d;
              if (tau < 0 || tau > 1.8) return null;
              return <circle key={i} cx={px(EL[1]).x} cy={px(EL[1]).y} r={cam.s * 3 * easeOut(tau / 1.8)} fill="none" stroke={C.cream} strokeWidth={4 * (1 - tau / 1.8) + 0.5} opacity={1 - tau / 1.8} />;
            })}
            {blastTau < 0.35 ? <circle cx={px(EL[1]).x} cy={px(EL[1]).y} r={cam.s * 0.45 * (1 - blastTau / 0.35) + 10} fill={C.cream} /> : null}
          </g>
        ) : null}
        {/* the general assault from every side */}
        {assaultO > 0.001
          ? [
              [{x: 2.6, y: 1.8}, {x: 0.9, y: 0.75}],
              [{x: 3.0, y: -0.4}, {x: 1.1, y: -0.15}],
              [{x: 2.4, y: -2.2}, {x: 0.8, y: -0.95}],
              [{x: 0.4, y: -3.0}, {x: -0.05, y: -1.05}],
              [{x: -2.6, y: -2.2}, {x: -1.0, y: -0.95}],
              [{x: -3.3, y: 0.1}, {x: -1.65, y: 0.05}],
              [{x: -2.5, y: 2.6}, {x: -1.0, y: 1.45}],
              [{x: 0.3, y: 3.3}, {x: -0.15, y: 1.85}],
            ].map(([f, to], i) => (
              <Arrow key={i} id={`as${i}`} from={px(f)} to={px(to)} k={clamp01(assault * 1.3 - i * 0.04)} opacity={assaultO} width={6} head={22} bend={i % 2 ? 0.1 : -0.1} />
            ))
          : null}
      </Svg>
      {blastTau > 0 && blastTau < 0.8 ? <AbsoluteFill style={{background: C.cream, opacity: 0.55 * (1 - blastTau / 0.8)}} /> : null}

      {/* A1 in section: 49 m of tunnel, 15 days and nights, a 1,000 kg charge */}
      {xsec > 0.001 ? (
        <>
          <Dim o={0.9 * xsec} />
          <Svg opacity={xsec}>
            <path d={`${polyD(HILL)} L 1800 1080 L 120 1080 Z`} fill={C.floor} />
            <path d={polyD(HILL)} fill="none" stroke={C.creamDim} strokeWidth={2.2} />
            {/* the bunker on the crown */}
            <rect x={930} y={392} width={130} height={34} rx={6} fill={C.bg} stroke={C.fr} strokeWidth={3} />
            <MapLabel x={995} y={372} text="HẦM NGẦM CỦA PHÁP" size={17} color={C.fr} anchor="middle" />
            <path d={polyD(head(TUNNEL, tunAcc, dig))} fill="none" stroke={C.cream} strokeWidth={7} strokeDasharray="2 9" strokeLinecap="round" />
            {dig > 0.02 ? (
              <circle cx={along(TUNNEL, tunAcc, dig * tunAcc[tunAcc.length - 1]).x} cy={along(TUNNEL, tunAcc, dig * tunAcc[tunAcc.length - 1]).y} r={7} fill={C.redHi} />
            ) : null}
            <MapLabel x={1250} y={712} text="ĐƯỜNG HẦM 49 M · 15 NGÀY ĐÊM" size={18} color={C.cream} anchor="end" opacity={prog(t, frac('c7d', 0.5), frac('c7d', 0.5) + 0.5)} />
            {charge > 0.001 ? (
              <g>
                <circle cx={1000} cy={600} r={46 * charge} fill={C.red} opacity={0.25 + 0.15 * Math.sin(t * 6)} />
                <rect x={972} y={583} width={56 * charge} height={34 * charge} fill={C.red} />
                <MapLabel x={1000} y={660} text="GẦN 1.000 KG BỘC PHÁ" size={18} color={C.redHi} anchor="middle" opacity={charge} />
              </g>
            ) : null}
            <MapLabel x={1660} y={752} text="TRẬN ĐỊA CỦA TA" size={16} color={C.creamDim} anchor="middle" />
          </Svg>
        </>
      ) : null}
      <Callout t={t} a={L('c7d').a} b={L('c7e').b + 0.5} x={150} y={170} width={760} kicker="ĐỒI A1 · CÔNG BINH" text="Đào hầm vào lòng đồi" size={56} />

      <Callout t={t} a={frac('c7b', 0.6)} b={L('c7c').a + 0.1} x={150} y={300} width={620} kicker="CỤM CỨ ĐIỂM PHÍA ĐÔNG" text="Chỉ còn A1 và C2" size={58} scrim />
      <Callout t={t} a={frac('c7c', 0.15)} b={L('c7m').a} x={150} y={300} width={640} kicker="4.5.1954 · BỘ CHỈ HUY PHÁP" text="Kế hoạch rút chạy “Albatros”" size={54} scrim />
      <Callout t={t} a={frac('c7m', 0.1)} b={L('c7m').b + 0.5} x={150} y={300} width={640} kicker="3.5.1954" text="Pháp vẫn thả thêm lính dù tăng viện" size={50} scrim />
      <BigNumber t={t} a={frac('c7f2', 0.2)} b={L('c7f2').b + 0.6} value={72} x={150} y={270} kicker="12 DÀN HỎA TIỄN 6 NÒNG" label="quả đạn mỗi loạt bắn" size={140} color={C.redHi} dur={0.8} />
      <Callout t={t} a={BLAST + 0.9} b={L('c7h').a} x={150} y={300} width={640} kicker="20:30 · 6.5.1954" text="Hiệu lệnh tổng công kích" size={58} scrim />
      <Callout t={t} a={frac('c7h', 0.45)} b={ch.end + 0.4} x={150} y={300} width={660} kicker="4 GIỜ SÁNG 7.5.1954" text="Đồi A1 thuộc về quân ta" size={58} note="chìa khóa của cả tập đoàn cứ điểm" scrim />
    </>
  );
};

/* ------------------------------------------------------------------ */
/* Chapter 8 — 7 May 1954                                              */
/* ------------------------------------------------------------------ */


export const C8: React.FC<SceneProps> = ({t, cam, valleyA}) => {
  const ch = CH('c8');
  if (!live(t, ch.start, ch.end + 0.6)) return null;
  const px = (p: P) => toPx(p, cam);
  const cross = prog(t, frac('c8a2', 0.05), frac('c8a2', 0.05) + 1.4, easeOut);
  const crossO = env(t, frac('c8a2', 0.05), L('c8b').a + 0.4, 0.2, 0.5);
  const hero = env(t, FLAG_AT, L('c8d').a + 0.6, 0.05, 0.7);
  const wash = prog(t, FLAG_AT + 0.4, FLAG_AT + 3.0, easeOut) * env(t, FLAG_AT, ch.end + 0.4, 0.1, 0.6);
  const hq = px(HQ);
  const flagSmall = prog(t, L('c8d').a + 0.2, L('c8d').a + 0.9, easeOut) * env(t, L('c8d').a, ch.end + 0.4, 0.1, 0.5);

  return (
    <>
      <Svg opacity={valleyA}>
        {wash > 0.001 ? <circle cx={hq.x} cy={hq.y} r={Math.max(W, H) * 1.2 * wash} fill={C.red} opacity={0.13 * wash} /> : null}
        {WHITE_FLAGS.map(({cluster, i}) => {
          const p = post(cluster, i);
          const fell = takenAt(cluster, i);
          const k = prog(t, fell - 0.45, fell - 0.1, easeOut) * env(t, fell - 0.45, FLAG_AT + 0.3, 0.05, 0.5);
          const q = px(p);
          return <WhiteFlag key={`${cluster}${i}`} x={q.x + 4} y={q.y - 6} k={k} t={t} size={Math.max(10, Math.min(22, cam.s * 0.1))} />;
        })}
        <Arrow id="br1" from={px({x: 0.95, y: 0.12})} to={px({x: 0.05, y: 0.04})} k={cross} opacity={crossO} width={7} head={26} bend={0.05} />
        <Arrow id="br2" from={px({x: 0.9, y: 0.5})} to={px({x: 0.12, y: 0.42})} k={clamp01(cross * 1.15 - 0.15)} opacity={crossO} width={6} head={22} bend={-0.08} />
        <MapLabel x={px(BRIDGE).x + 14} y={px(BRIDGE).y + 34} text="CẦU MƯỜNG THANH" size={17} color={C.cream} opacity={env(t, L('c8e').a, L('c8b').a)} />
        <MapLabel x={px(P507).x + 18} y={px(P507).y - 30} text="507 · CỜ TRẮNG" size={18} color={C.cream} opacity={env(t, frac('c8e', 0.5), L('c8a2').b)} />
        {flagSmall > 0.001 ? (
          <g opacity={flagSmall}>
            <line x1={hq.x} y1={hq.y} x2={hq.x} y2={hq.y - 34} stroke={C.cream} strokeWidth={2.4} />
            <path d={`M ${hq.x} ${hq.y - 34} L ${hq.x + 26} ${hq.y - 30} L ${hq.x + 26} ${hq.y - 14} L ${hq.x} ${hq.y - 18} Z`} fill={C.red} />
            <polygon points={star(hq.x + 12, hq.y - 24, 5)} fill={C.gold} />
          </g>
        ) : null}
        <MapLabel x={px(post('hongCum', 6)).x + 22} y={px(post('hongCum', 6)).y - 14} text="HỒNG CÚM · NỬA ĐÊM" size={17} color={C.redHi} opacity={env(t, frac('c8d', 0.55), ch.end + 0.4)} />
      </Svg>
      <Dim o={0.45 * hero} />
      <Svg>
        <HeroFlag t={t} x={hq.x} y={hq.y} t0={FLAG_AT} o={hero} />
      </Svg>
      <Callout t={t} a={frac('c8b', 0.15)} b={L('c8c2').a + 0.05} x={150} y={300} width={720} kicker="17:30 · 7.5.1954" text="De Castries và toàn bộ Bộ tham mưu bị bắt sống" size={52} scrim />
      {hero > 0.001 ? (
        <div style={{position: 'absolute', right: W - hq.x + 26, top: hq.y - 40, textAlign: 'right', opacity: env(t, FLAG_AT + 1.8, L('c8d').a + 0.3, 0.6, 0.5)}}>
          <div style={{fontFamily: F.mono, fontSize: 19, letterSpacing: '0.24em', color: 'rgba(236,228,208,0.7)'}}>17:30 · 7.5.1954</div>
        </div>
      ) : null}
    </>
  );
};

/* ------------------------------------------------------------------ */
/* Chapter 9 — the outcome                                             */
/* ------------------------------------------------------------------ */

export const C9: React.FC<SceneProps> = ({t, cam, regionA}) => {
  const ch = CH('c9');
  if (!live(t, ch.start, ch.end + 0.6)) return null;
  const px = (p: P) => toPx(p, cam);
  const card = env(t, ch.start + 0.2, L('c9c').a - 0.2, 0.8, 0.6);
  const p17 = prog(t, frac('c9d', 0.5), frac('c9d', 0.5) + 1.4, easeInOut);
  const p17o = env(t, frac('c9d', 0.45), L('c9e').a + 1.4, 0.3, 0.8);
  const a = px({x: PARALLEL_17.x0, y: PARALLEL_17.y});
  const b = px({x: PARALLEL_17.x1, y: PARALLEL_17.y});

  return (
    <>
      <Dim o={0.86 * card} />
      <BigNumber t={t} a={frac('c9a', 0.05)} b={L('c9b').a + 0.1} value={56} x={150} y={300} label="ngày đêm" size={120} dur={1.0} />
      <BigNumber t={t} a={frac('c9a', 0.3)} b={L('c9b').a + 0.1} value={16200} x={540} y={300} label="quân địch bị tiêu diệt và bị bắt" size={120} color={C.redHi} dur={1.4} />
      <BigNumber t={t} a={frac('c9a', 0.72)} b={L('c9b').a + 0.1} value={62} x={1180} y={300} label="máy bay bị bắn rơi" size={120} dur={1.0} />
      <div style={{position: 'absolute', left: 150, top: 520, fontFamily: F.mono, fontSize: 19, letterSpacing: '0.24em', color: 'rgba(236,228,208,0.62)', opacity: env(t, frac('c9a', 0.3), L('c9b').a + 0.1)}}>
        THEO SỐ LIỆU CỦA VIỆT NAM
      </div>

      <BigNumber t={t} a={frac('c9b', 0.3)} b={L('c9f').a + 0.1} value={4000} x={150} y={330} kicker="PHÍA VIỆT NAM CÔNG BỐ · HƠN" label="chiến sĩ hy sinh" size={120} dur={1.2} />
      <BigNumber t={t} a={frac('c9b', 0.68)} b={L('c9f').a + 0.1} value={2200} x={960} y={330} kicker="PHÍA PHÁP · HƠN" label="người tử trận" size={120} color={C.fr} dur={1.0} />
      <Callout t={t} a={frac('c9b', 0.02)} b={L('c9f').a + 0.1} x={150} y={150} width={1400} text="Chiến thắng phải trả bằng xương máu" size={52} />

      <Callout t={t} a={frac('c9f', 0.1)} b={L('c9g').a + 0.1} x={150} y={320} width={1000} kicker="PARIS · 6.1954" text="Chính phủ Laniel sụp đổ" size={64} />
      <Callout t={t} a={frac('c9g', 0.08)} b={L('c9c').a - 0.2} x={150} y={320} width={1100} kicker="ĐÔNG DƯƠNG" text="Trận đánh lớn cuối cùng của quân đội Pháp" size={60} />

      <Callout t={t} a={frac('c9c', 0.15)} b={L('c9d').a + 0.1} x={150} y={300} width={640} kicker="8.5.1954 · GIƠNEVƠ" text="Hội nghị bàn về Đông Dương" size={54} scrim />
      <DateStamp t={t} a={L('c9d').a + 0.1} b={L('c9e').a + 0.2} date="21.7.1954" note="HIỆP ĐỊNH GIƠNEVƠ" />
      <Callout
        t={t}
        a={frac('c9d', 0.12)}
        b={L('c9e').a + 0.1}
        x={150}
        y={300}
        width={620}
        kicker="HIỆP ĐỊNH GIƠNEVƠ"
        text="Quân Pháp phải rút khỏi Đông Dương"
        size={50}
        note="Việt Nam tạm thời chia làm hai miền tại vĩ tuyến 17"
        scrim
      />
      <Svg opacity={regionA * p17o}>
        <line x1={a.x} y1={a.y} x2={lerp(a.x, b.x, p17)} y2={b.y} stroke={C.cream} strokeWidth={3} strokeDasharray="10 7" />
        <MapLabel x={b.x + 16} y={b.y + 6} text="VĨ TUYẾN 17" size={18} color={C.cream} opacity={prog(t, frac('c9d', 0.5) + 1.0, frac('c9d', 0.5) + 1.5)} />
      </Svg>
      <Callout t={t} a={frac('c9e', 0.08)} b={ch.end + 0.3} x={150} y={300} width={660} kicker="1858 — 1954" text="Khép lại gần một thế kỷ thống trị thực dân" size={52} note="và cổ vũ phong trào giải phóng dân tộc trên khắp thế giới" scrim />
    </>
  );
};

/* ------------------------------------------------------------------ */
/* Chapter 10 — end card and credits                                   */
/* ------------------------------------------------------------------ */

const CREDITS: [string, string][] = [
  ['TƯ LIỆU', 'Báo Nhân Dân · Bảo tàng Lịch sử Quốc gia · Báo Lao Động · TTXVN/VietnamPlus'],
  ['BẢN ĐỒ', 'Natural Earth (dữ liệu phạm vi công cộng) · sơ đồ minh họa, không theo tỉ lệ'],
  ['GIỌNG ĐỌC AI', 'VieNeu-TTS · giọng Thiện Minh'],
  ['DỰNG HÌNH', 'Remotion · bộ công cụ claude-motion'],
];

export const C10: React.FC<SceneProps> = ({t}) => {
  const ch = CH('c10');
  if (!live(t, ch.start - 0.2, ch.end + 0.1)) return null;
  const title = env(t, ch.start + 0.4, ch.end - 0.2, 1.0, 1.2);
  const memo = env(t, frac('c10a', 0.45), ch.end - 0.2, 0.9, 1.2);
  const credits = env(t, L('c10a').b + 1.2, ch.end - 0.2, 0.9, 1.2);
  const black = prog(t, ch.end - 1.6, ch.end - 0.1, easeInOut);
  return (
    <>
      <div style={{position: 'absolute', left: 150, top: 300, opacity: title}}>
        <div style={{fontFamily: F.mono, fontSize: 19, letterSpacing: '0.24em', color: 'rgba(236,228,208,0.62)', marginBottom: 18}}>13.3 — 7.5.1954</div>
        <div style={{fontFamily: F.serif, fontWeight: 700, fontSize: 140, lineHeight: 1.05, letterSpacing: '-0.01em', color: C.cream}}>Điện Biên Phủ</div>
        <div style={{marginTop: 18, fontFamily: F.serif, fontStyle: 'italic', fontSize: 48, color: C.creamDim}}>
          56 ngày đêm
        </div>
        <div style={{marginTop: 44, fontFamily: F.serif, fontStyle: 'italic', fontSize: 38, color: C.redHi, opacity: memo}}>Xin tưởng nhớ những người đã ngã xuống</div>
      </div>
      <div style={{position: 'absolute', left: 150, bottom: 150, opacity: credits}}>
        {CREDITS.map(([k, v]) => (
          <div key={k} style={{display: 'flex', gap: 24, marginTop: 12, alignItems: 'baseline'}}>
            <div style={{width: 210, fontFamily: F.mono, fontSize: 16, letterSpacing: '0.22em', color: 'rgba(236,228,208,0.55)'}}>{k}</div>
            <div style={{fontFamily: F.sans, fontSize: 22, color: C.creamDim}}>{v}</div>
          </div>
        ))}
      </div>
      {black > 0.001 ? <AbsoluteFill style={{background: '#000', opacity: black}} /> : null}
    </>
  );
};
