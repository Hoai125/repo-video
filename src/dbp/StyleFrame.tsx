import React from 'react';
import {AbsoluteFill} from 'remotion';
import {Grain} from '../components/primitives';
import {POS} from './geo';
import {Cam, MapBase, Post, toPx} from './ValleyMap';
import {C, F, H, W, useDbpFonts} from './theme';

// Look test for the Điện Biên Phủ film: title card over the schematic basin.
export const DBPStyle: React.FC = () => {
  useDbpFonts();
  const cam: Cam = {cx: -5, cy: -0.6, s: 80};
  const ring = toPx({x: 0.15, y: 0.55}, cam);
  const label = (p: {x: number; y: number}, text: string, dx = 0, dy = 0, color: string = C.muted) => {
    const q = toPx(p, cam);
    return (
      <text
        x={q.x + dx}
        y={q.y + dy}
        fontFamily={F.mono}
        fontSize={15}
        letterSpacing="0.2em"
        fill={color}
        stroke={C.bg}
        strokeWidth={5}
        strokeLinejoin="round"
        paintOrder="stroke"
      >
        {text}
      </text>
    );
  };

  return (
    <AbsoluteFill style={{background: C.bg, overflow: 'hidden'}}>
      <MapBase cam={cam} />
      <svg width={W} height={H} style={{position: 'absolute', inset: 0}}>
        <circle
          cx={ring.x}
          cy={ring.y}
          r={2.5 * cam.s}
          fill="none"
          stroke={C.red}
          strokeWidth={3}
          strokeDasharray="16 11"
          opacity={0.85}
        />
        {label({x: 1.55, y: 5.2}, 'SÔNG NẬM RỐM', 14, 0, 'rgba(120,160,172,0.75)')}
        {label({x: -0.37, y: 1.0}, 'SÂN BAY', -112, 6)}
        <Post p={POS.docLap} cam={cam} label="ĐỘC LẬP" />
        <Post p={POS.himLam} cam={cam} label="HIM LAM" />
        <Post p={POS.banKeo} cam={cam} label="BẢN KÉO" side="l" />
        <Post p={POS.d1} cam={cam} size={12} />
        <Post p={POS.c1} cam={cam} size={12} />
        <Post p={POS.a1} cam={cam} label="A1" size={12} labelSize={16} />
        <Post p={POS.c2} cam={cam} size={12} />
        <Post p={POS.p206} cam={cam} size={12} />
        <Post p={POS.hq} cam={cam} label="MƯỜNG THANH" side="l" size={20} />
        <Post p={POS.hongCum} cam={cam} label="HỒNG CÚM" />
      </svg>

      <AbsoluteFill
        style={{
          background:
            'linear-gradient(90deg, rgba(14,16,14,0.97) 0%, rgba(14,16,14,0.9) 34%, rgba(14,16,14,0.35) 56%, rgba(14,16,14,0) 66%)',
        }}
      />
      <AbsoluteFill
        style={{
          background: 'radial-gradient(ellipse 80% 80% at 60% 50%, rgba(0,0,0,0) 55%, rgba(0,0,0,0.6) 100%)',
        }}
      />

      <div style={{position: 'absolute', left: 150, top: 318}}>
        <div style={{fontFamily: F.mono, fontSize: 20, letterSpacing: '0.24em', color: C.muted}}>
          CHIẾN DỊCH LỊCH SỬ · 1954
        </div>
        <div
          style={{
            marginTop: 26,
            fontFamily: F.serif,
            fontWeight: 700,
            fontSize: 150,
            lineHeight: 1.08,
            letterSpacing: '-0.015em',
            color: C.cream,
          }}
        >
          Điện Biên Phủ
        </div>
        <div style={{marginTop: 18, fontFamily: F.serif, fontSize: 54, color: C.creamDim}}>
          56 ngày đêm đi tới <span style={{fontStyle: 'italic', color: C.redHi}}>toàn thắng</span>
        </div>
        <div style={{marginTop: 46, fontFamily: F.mono, fontSize: 22, letterSpacing: '0.18em', color: C.muted}}>
          13.3.1954 — 7.5.1954
        </div>
      </div>

      <div
        style={{
          position: 'absolute',
          right: 90,
          bottom: 70,
          fontFamily: F.mono,
          fontSize: 14,
          letterSpacing: '0.22em',
          color: C.muted,
        }}
      >
        SƠ ĐỒ MINH HỌA · KHÔNG THEO TỈ LỆ
      </div>
      <Grain frame={0} opacity={0.07} />
    </AbsoluteFill>
  );
};
