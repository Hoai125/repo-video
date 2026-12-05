import React from 'react';
import {Composition, Still} from 'remotion';
import {ArticleCover} from './ArticleCover';
import {EffortVideo} from './EffortVideo';
import {DBPStyle} from './dbp/StyleFrame';
import {DBPFilm, DBPProbe} from './dbp/DBPFilm';
import {TLD} from './dbp/tl';
import {FPS, H, TL, W} from './lib';

export const Root: React.FC = () => (
  <>
    <Composition
      id="EffortVideo"
      component={EffortVideo}
      durationInFrames={Math.round(TL.duration * FPS)}
      fps={FPS}
      width={W}
      height={H}
    />
    <Still id="ArticleCover" component={ArticleCover} width={2000} height={800} />
    <Still id="DBPStyle" component={DBPStyle} width={1920} height={1080} />
    <Composition
      id="DienBienPhu"
      component={DBPFilm}
      durationInFrames={Math.ceil(TLD.duration * TLD.fps)}
      fps={TLD.fps}
      width={1920}
      height={1080}
    />
    <Composition
      id="DBPProbe"
      component={DBPProbe}
      durationInFrames={1}
      fps={30}
      width={1920}
      height={1080}
      defaultProps={{times: [1]}}
      calculateMetadata={({props}) => ({durationInFrames: Math.max(1, props.times.length)})}
    />
  </>
);
