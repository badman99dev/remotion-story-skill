import React from 'react';
import {ThreeCanvas} from '@remotion/three';
import {AbsoluteFill, useVideoConfig} from 'remotion';
import {BaseHero, CameraRig, MountainValleyBg} from '../library';

/* 45° top-down (diorama) shot of the Pahad + Maidan scene. */
const WorldStage: React.FC = () => (
  <>
    <MountainValleyBg timeOfDay="day" />
    <BaseHero position={[-0.6, -3.3, 0]} action="walk" expression="happy" />
    <BaseHero position={[1.5, -3.3, 0]} action="wave" expression="happy" scale={0.92} facing={-1} />
  </>
);

export const Valley45: React.FC = () => {
  const {width, height} = useVideoConfig();
  return (
    <AbsoluteFill style={{background: '#6fa8d8'}}>
      <ThreeCanvas width={width} height={height} style={{backgroundColor: '#6fa8d8'}}>
        <WorldStage />
        <CameraRig
          mode="3d"
          elevationDeg={45}
          orbit={[-0.45, -0.45]}
          orbitTarget={[0.4, -3.4, -4]}
          zoom={[19, 19, 19]}
          lookY={[-1, -1, -1]}
        />
      </ThreeCanvas>
    </AbsoluteFill>
  );
};