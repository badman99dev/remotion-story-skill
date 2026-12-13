import React from 'react';
import {Composition} from 'remotion';
// import {MyStory} from './scenes/MyStory';

/** One place for the format. Change here, every video follows. */
export const FORMAT = {fps: 30, width: 1080, height: 1920} as const; // vertical (Shorts/Reels)
// export const FORMAT = {fps: 30, width: 1920, height: 1080} as const; // landscape

/** Register a scene with shared format; only id/component/duration vary. */
const scene = (id: string, component: React.FC<any>, durationInFrames: number, defaultProps?: Record<string, unknown>) => (
  <Composition
    key={id}
    id={id}
    component={component}
    durationInFrames={durationInFrames}
    defaultProps={{showDebugHud: false, ...defaultProps}}
    {...FORMAT}
  />
);

export const RemotionRoot: React.FC = () => (
  <>
    {/* {scene('MyStory', MyStory, timeline.totalFrames)} */}
  </>
);
