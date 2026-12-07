import React from 'react';
import {ThreeCanvas} from '@remotion/three';
import {AbsoluteFill, useVideoConfig} from 'remotion';
import {BaseHero, CameraRig, Collider, GuardHud, NightCityBg} from '../library';

/**
 * EngineTest — proves the Camera Collision Guard (Rule 6).
 * A wall sits at z = 6.2; the camera dollies z = 20 → 3 and would pass THROUGH
 * it. The guard clamps the camera to the safe boundary and reports:
 *   [CameraGuard] frame N: camera clipped into "WallZ" → clamped to safe boundary
 * (both to console.warn AND on-screen via <GuardHud>).
 */

const CAMERA = {
  mode: '2.5d' as const,
  preset: 'dramaticZoom' as const,
  zoom: [20, 20, 3] as [number, number, number],
  lookY: [-3, -3, -3] as [number, number, number],
  enableCollisionGuard: true,
};

const WorldStage: React.FC = () => (
  <>
    <NightCityBg timeOfDay="night" />
    <BaseHero position={[0, -3.0, 0]} action="walk" showPins />

    {/* visible wall */}
    <mesh position={[0, 0, 6.2]} renderOrder={200}>
      <planeGeometry args={[30, 24]} />
      <meshBasicMaterial color="#101a2c" />
    </mesh>
  </>
);

export const EngineTest: React.FC = () => {
  const {width, height} = useVideoConfig();
  return (
    <AbsoluteFill style={{background: '#05070d'}}>
      {/* colliders live in the DOM layer (invisible) so the HUD can read them */}
      <Collider name="WallZ" min={[-9, -12, 6]} max={[9, 12, 6.3]} blocksLook />

      <ThreeCanvas width={width} height={height} style={{backgroundColor: '#05070d'}}>
        <WorldStage />
        <CameraRig {...CAMERA} />
      </ThreeCanvas>

      <GuardHud camera={CAMERA} />
    </AbsoluteFill>
  );
};