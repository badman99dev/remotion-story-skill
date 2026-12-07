import React from 'react';
import {ThreeCanvas} from '@remotion/three';
import {AbsoluteFill, Sequence, useVideoConfig} from 'remotion';
import {AuraGlow, BaseHero, CameraRig, MountainValleyBg} from '../library';

/* ===================== Part 1 — WorldStage (NO camera) =====================
 * Pahad + Maidan diorama, non-destructive aura, and the acting.
 * ========================================================================= */
const WorldStage: React.FC = () => (
  <>
    <MountainValleyBg timeOfDay="day" />

    {/* divine aura — separate additive plane behind the walking hero */}
    <AuraGlow color="#fff2b0" radius={1.15} opacity={0.26} position={[-0.6, -2.0]} charZ={0} behind />

    {/* hero walks across the maidan */}
    <Sequence from={0} layout="none">
      <BaseHero position={[-0.6, -3.3, 0]} action="walk" expression="happy" />
    </Sequence>

    {/* a friend waves, standing on the same ground plane (z-zone of the stage) */}
    <Sequence from={30} layout="none">
      <BaseHero position={[1.5, -3.3, 0]} action="wave" expression="happy" scale={0.92} facing={-1} />
    </Sequence>
  </>
);

/* ================== Part 2 — CameraDirector (record pass) ================= */
const CameraDirector: React.FC = () => (
  <CameraRig
    mode="2.5d"
    preset="dramaticZoom"
    zoom={[15, 15, 14]}
    lookY={[-3.2, -3.2, -3.1]}
    panX={[1.4, 1.4, -1.6]}
    enableCollisionGuard
  />
);

export const ValleyTest: React.FC = () => {
  const {width, height} = useVideoConfig();
  return (
    <AbsoluteFill style={{background: '#6fa8d8'}}>
      <ThreeCanvas width={width} height={height} style={{backgroundColor: '#6fa8d8'}}>
        <WorldStage />
        <CameraDirector />
      </ThreeCanvas>
    </AbsoluteFill>
  );
};