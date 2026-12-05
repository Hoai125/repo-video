import React from 'react';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {Grain} from '../components/primitives';
import {band} from '../lib';
import {camAt} from './camera';
import {RegionMap} from './RegionMap';
import {C0, C1, C2, C3, postsGlow, regionGlow} from './scenes/Act1';
import {C4, C5, C6, SiegeLayer} from './scenes/Act2';
import {C7, C8, C9, C10, shakeAt} from './scenes/Act3';
import {FLAG_AT} from './beats';
import {prog} from '../lib';
import {L} from './tl';
import {CampaignClock} from './kit';
import {CH} from './tl';
import {PostsLayer} from './stage';
import {C, FPS, useDbpFonts} from './theme';
import {ChapterLayer, Subtitles} from './ui';
import {MapBase} from './ValleyMap';

export const DBPFrame: React.FC<{t: number; frame: number}> = ({t, frame}) => {
  useDbpFonts();
  const cam = camAt(t);
  const ls = Math.log(cam.s);
  // The valley fades in as the camera closes on it; the region map fades out.
  const valleyA = band(ls, Math.log(7), Math.log(18));
  const regionA = 1 - band(ls, Math.log(14), Math.log(40));
  const glow = regionGlow(t);
  const props = {t, cam, valleyA, regionA};
  const sh = shakeAt(t);
  const siegeA = valleyA * (1 - prog(t, CH('c9').start, CH('c9').start + 1.2));
  return (
    <AbsoluteFill style={{background: C.bg, overflow: 'hidden'}}>
      <AbsoluteFill style={{transform: `translate(${sh.x}px, ${sh.y}px)`}}>
      <RegionMap cam={cam} alpha={regionA} vnGlow={glow.vn} laoGlow={glow.lao} />
      {valleyA > 0.001 ? (
        <AbsoluteFill style={{opacity: valleyA}}>
          <MapBase cam={cam} />
        </AbsoluteFill>
      ) : null}
      <SiegeLayer t={t} cam={cam} alpha={siegeA} />
      <PostsLayer t={t} cam={cam} alpha={valleyA} glow={postsGlow(t)} />
      <C0 {...props} />
      <C1 {...props} />
      <C2 {...props} />
      <C3 {...props} />
      <C4 {...props} />
      <C5 {...props} />
      <C6 {...props} />
      <C7 {...props} />
      <C8 {...props} />
      <C9 {...props} />
      </AbsoluteFill>
      <AbsoluteFill style={{background: 'radial-gradient(ellipse 85% 80% at 50% 50%, rgba(0,0,0,0) 58%, rgba(0,0,0,0.55) 100%)'}} />
      <AbsoluteFill style={{background: 'linear-gradient(to top, rgba(0,0,0,0.6) 0%, rgba(0,0,0,0) 22%)'}} />
      <CampaignClock
        t={t}
        end={CH('c8').end - 0.2}
        hide={[
          [CH('c6').start - 0.1, CH('c6').start + 3.6],
          [CH('c7').start - 0.1, CH('c7').start + 3.6],
          [CH('c8').start - 0.1, CH('c8').start + 3.6],
          [L('c7d').a - 0.3, L('c7e').b + 0.6],
          [FLAG_AT - 0.3, L('c8d').a + 0.1],
        ]}
      />
      <ChapterLayer t={t} />
      <C10 {...props} />
      <Subtitles t={t} />
      <Grain frame={frame} opacity={0.06} />
    </AbsoluteFill>
  );
};

export const DBPFilm: React.FC = () => {
  const frame = useCurrentFrame();
  return <DBPFrame t={frame / FPS} frame={frame} />;
};

/** Review helper: frame i of this composition shows the film at times[i]. */
export const DBPProbe: React.FC<{times: number[]}> = ({times}) => {
  const frame = useCurrentFrame();
  const t = times[Math.min(frame, times.length - 1)] ?? 0;
  return <DBPFrame t={t} frame={Math.round(t * FPS)} />;
};
