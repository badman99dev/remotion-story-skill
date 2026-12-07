import React from 'react';
import {ThreeCanvas} from '@remotion/three';
import {AbsoluteFill, Sequence, useVideoConfig} from 'remotion';
import {AuraGlow, BaseHero, CameraRig, NightCityBg} from '../library';

/* ===================== Part 1 — WorldStage (NO camera) =====================
 * Diorama + props + VFX + the full timeline acting, in world coordinates.
 * ========================================================================= */
const WorldStage: React.FC = () => (
  <>
    <NightCityBg timeOfDay="night" />

    {/* non-destructive VFX: additive aura plane behind the hero (Rule 2) */}
    <AuraGlow color="#66ccff" radius={1.7} opacity={0.5} position={[0, -2.2]} charZ={0} behind />

    <Sequence from={0} durationInFrames={75} layout="none">
      <BaseHero position={[0, -3.0, 0]} action="walk" showPins expression="happy" />
    </Sequence>
    <Sequence from={75} layout="none">
      <BaseHero position={[0, -3.0, 0]} action="wave" showPins expression="happy" />
    </Sequence>
  </>
);

/* ================== Part 2 — CameraDirector (record pass) =================
 * Added LAST. Records the acting from a natural Watcher POV.
 * ========================================================================= */
const CameraDirector: React.FC = () => (
  <CameraRig
    mode="2.5d"
    preset="dramaticZoom"
    zoom={[15, 15, 12.5]}
    lookY={[-3.4, -3.4, -3.2]}
    enableCollisionGuard
  />
);

export const HeroCityTest: React.FC = () => {
  const {width, height} = useVideoConfig();
  return (
    <AbsoluteFill style={{background: '#05070d'}}>
      <ThreeCanvas width={width} height={height} style={{backgroundColor: '#05070d'}}>
        <WorldStage />
        <CameraDirector />
      </ThreeCanvas>
    </AbsoluteFill>
  );
};