import React, {useMemo} from 'react';
import {ThreeCanvas} from '@remotion/three';
import {AbsoluteFill, Easing, interpolate, useCurrentFrame, useVideoConfig} from 'remotion';
import * as THREE from 'three';
import {CameraRig, GuardHud, StageLight} from '../engine';
import {
  DESK_Y,
  DataCableWithCurrent3D,
  DeskAndStudioBg,
  ElectricBoard3D,
  PhoneExplodable3D,
} from '../library/models/PhoneCharging3D';

const EASE = Easing.bezier(0.25, 0.1, 0.25, 1);

/* ============ Part 1 — WorldStage ============ */
const WorldStage: React.FC = () => {
  const frame = useCurrentFrame();

  // 1) X-ray opacity: fades 1 -> 0 (25..42), returns 0 -> 1 (82..96)
  const shellOpacity =
    frame < 82
      ? interpolate(frame, [25, 42], [1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: EASE})
      : interpolate(frame, [82, 96], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: EASE});

  // 2) Charging state: true until unplug at 98, false during float/dismantle, true again after re-plug at 244!
  const isCharging = frame < 98 || frame >= 260;
  const showCurrent = (frame >= 32 && frame < 88) || frame >= 264;
  const pulsePhase = (frame * 0.025) % 1;

  const batteryFill = interpolate(frame, [28, 92], [0.55, 0.94], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  // 3) Cable unplug (95..112) & re-plug (232..246)
  const unplugOffset =
    frame < 180
      ? interpolate(frame, [95, 112], [0, 0.72], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: EASE})
      : interpolate(frame, [246, 260], [0.72, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: EASE});

  // 4) Phone float upright in mid-air (112..138 up, 206..230 back to desk)
  const floatT =
    frame < 175
      ? interpolate(frame, [112, 138], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: EASE})
      : interpolate(frame, [224, 244], [1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: EASE});

  const hoverBob = floatT * Math.sin(frame * 0.08) * 0.04;
  const phoneY = DESK_Y + 0.02 + floatT * 1.25 + hoverBob;
  const phoneRotX = interpolate(floatT, [0, 1], [-Math.PI / 2, 0]);
  const phoneRotY = interpolate(floatT, [0, 1], [0, -0.68]);
  const phoneRotZ = interpolate(floatT, [0, 1], [0.08, 0]);

  // 5) Exploded Dismantle effect (138..162 expand, 162..188 hold, 188..208 reassemble)
  const explode =
    frame < 175
      ? interpolate(frame, [138, 162], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: EASE})
      : interpolate(frame, [212, 226], [1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: EASE});

  const cableCurve = useMemo(() => {
    const start = new THREE.Vector3(-1.85, DESK_Y + 1.55, -2.75);
    const mid1 = new THREE.Vector3(-1.6, DESK_Y + 0.16, -1.4);
    const mid2 = new THREE.Vector3(-0.95, DESK_Y + 0.08, 1.85 + unplugOffset * 0.4);
    const end = new THREE.Vector3(0.08, DESK_Y + 0.08, 1.46 + unplugOffset);
    return new THREE.CatmullRomCurve3([start, mid1, mid2, end]);
  }, [unplugOffset]);

  return (
    <>
      <StageLight yawDeg={10} elevationDeg={22} z={12} aim={[0, DESK_Y + 0.8, 0]} shadowCameraSize={14} />
      <DeskAndStudioBg />
      <ElectricBoard3D position={[-2.1, DESK_Y + 1.65, -3.1]} powerOn={isCharging} />
      <PhoneExplodable3D
        position={[0, phoneY, 0.35]}
        rotation={[phoneRotX, phoneRotY, phoneRotZ]}
        shellOpacity={shellOpacity}
        explode={explode}
        batteryFill={batteryFill}
        isCharging={isCharging}
        frame={frame}
      />
      <DataCableWithCurrent3D cableCurve={cableCurve} showCurrent={showCurrent} pulsePhase={pulsePhase} />
    </>
  );
};

/* ============ Part 2 — CameraDirector: Wide -> Zoom In -> Showcase Floating Dismantle -> Desk ============ */
const CAMERA_PROPS = {
  mode: '3d' as const,
  preset: 'orbit3D' as const,
  zoom: [8.5, 4.6, 5.9] as [number, number, number],
  orbit: [-0.24, 0.42] as [number, number],
  orbitTarget: [-0.2, DESK_Y + 0.92, 0.25] as [number, number, number],
  elevationDeg: 22,
  keyframeRatios: [0, 0.32, 0.72] as [number, number, number],
  enableCollisionGuard: true,
};

const CameraDirector: React.FC = () => <CameraRig {...CAMERA_PROPS} />;

export const PhoneExplainDemoScene: React.FC<{showDebugHud?: boolean}> = ({
  showDebugHud = false,
}) => {
  const {width, height} = useVideoConfig();
  return (
    <AbsoluteFill style={{background: '#cbd5e1'}}>
      <ThreeCanvas width={width} height={height} shadows="soft" style={{backgroundColor: '#cbd5e1'}}>
        <WorldStage />
        <CameraDirector />
      </ThreeCanvas>
      {showDebugHud && <GuardHud camera={CAMERA_PROPS} />}
    </AbsoluteFill>
  );
};
