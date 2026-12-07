import React from 'react';
import {ThreeCanvas} from '@remotion/three';
import {AbsoluteFill, Sequence, useCurrentFrame, useVideoConfig} from 'remotion';
import * as THREE from 'three';
import {
  BaseHero,
  CameraRig,
  HERO_PELVIS_Y,
  MountainValleyBg,
  solveHeroArmIK,
  solveHeroRig,
} from '../library';

/**
 * WalkPhysicsTest — proves the Blender-style rig upgrade (Rules 3 + 4):
 *  - parent-controlled child locks (shoulder→elbow [0°,145°], hip→knee [-140°,0°])
 *  - world-stabilised ankle during contact (heel→toe foot roll, flat shoe)
 *  - pelvis bounce + lateral weight shift + opposite arm/leg counter-swing
 *  - two-bone IK reach guard (orb sits beyond the 1.05-unit arm reach)
 *
 * Warnings are printed with console.warn AND shown on-screen by <PhysicsHud>,
 * because Remotion does not forward browser console output to the CLI.
 */

/** Right-arm IK target in PELVIS space (y=0 at the pelvis, y up). */
const TARGET: [number, number] = [1.18, 2.6]; // 1.41u away → past the 1.05u reach
const HERO_B: [number, number, number] = [1.5, -3.3, 0];
/** ikTarget is pelvis-space, so the orb needs the pelvis offset (+ the −1 mirror). */
const ORB: [number, number, number] = [
  HERO_B[0] - TARGET[0],
  HERO_B[1] - HERO_PELVIS_Y + TARGET[1],
  0.12,
];

const ReachOrb: React.FC = () => (
  <group position={ORB}>
    <mesh renderOrder={30}>
      <circleGeometry args={[0.26, 32]} />
      <meshBasicMaterial
        color="#7ef0ff"
        transparent
        opacity={0.35}
        blending={THREE.AdditiveBlending}
        depthWrite={false}
        toneMapped={false}
      />
    </mesh>
    <mesh position={[0, 0, 0.01]}>
      <circleGeometry args={[0.11, 24]} />
      <meshBasicMaterial color="#e8ffff" toneMapped={false} />
    </mesh>
  </group>
);

/* ===================== Part 1 — WorldStage (NO camera) ===================== */
const WorldStage: React.FC = () => (
  <>
    <MountainValleyBg timeOfDay="day" />

    {/* realistic weight-shift walk */}
    <Sequence from={0} layout="none">
      <BaseHero position={[-0.75, -3.3, 0]} action="walk" expression="happy" showPins />
    </Sequence>

    {/* idle hero reaching for an orb that is just out of reach */}
    <Sequence from={0} layout="none">
      <BaseHero
        position={HERO_B}
        action="idle"
        expression="surprised"
        facing={-1}
        ikTarget={TARGET}
        ikAllowStretch={false}
        showPins
      />
    </Sequence>

    <ReachOrb />
  </>
);

/* ================== Part 2 — CameraDirector (record pass) ================= */
const CameraDirector: React.FC = () => (
  <CameraRig
    mode="2.5d"
    preset="pan"
    zoom={[12.5, 12, 11]}
    lookY={[-3.3, -3.3, -3.0]}
    panX={[0.45, 0.35, -0.25]}
    enableCollisionGuard
  />
);

/* ------------------------------- on-screen log ---------------------------- */
const PhysicsHud: React.FC = () => {
  const frame = useCurrentFrame();
  const rig = solveHeroRig('walk', frame);
  const ik = solveHeroArmIK(TARGET, {allowStretch: false});
  const p = rig.pose;
  const warnings = Array.from(new Set([...rig.warnings, ...ik.warnings]));

  const lines = [
    '[locks] 12 pins · shoulder→elbow [0°,145°] · hip→knee [-140°,0°]',
    `[foot]  L ${p.stanceL ? 'contact ' : 'swing   '} world ${p.footWorldL.toFixed(1)}°  |  R ${
      p.stanceR ? 'contact ' : 'swing   '
    } world ${p.footWorldR.toFixed(1)}°`,
    `[ik]    armR elbow ${ik.elbowDeg.toFixed(1)}° · solved ${ik.distance.toFixed(2)}u · stretch ${ik.stretch.toFixed(2)}×`,
    ...warnings,
  ];

  return (
    <div
      style={{
        position: 'absolute',
        left: 20,
        top: 20,
        zIndex: 10,
        maxWidth: '94%',
        padding: '12px 16px',
        borderRadius: 8,
        background: 'rgba(4,10,18,0.72)',
        color: '#9be7ff',
        fontFamily: 'monospace',
        fontSize: 19,
        lineHeight: 1.4,
        whiteSpace: 'pre-wrap',
      }}
    >
      {lines.map((line) => (
        <div key={line} style={{color: line.startsWith('⚠️') ? '#ffb454' : undefined}}>
          {line}
        </div>
      ))}
    </div>
  );
};

export interface WalkPhysicsTestProps {
  /** Show the on-screen physics/warning overlay (debug only). Default false. */
  showDebugHud?: boolean;
}

export const WalkPhysicsTest: React.FC<WalkPhysicsTestProps> = ({showDebugHud = false}) => {
  const {width, height} = useVideoConfig();
  return (
    <AbsoluteFill style={{background: '#6fa8d8'}}>
      <ThreeCanvas width={width} height={height} style={{backgroundColor: '#6fa8d8'}}>
        <WorldStage />
        <CameraDirector />
      </ThreeCanvas>
      {showDebugHud && <PhysicsHud />}
    </AbsoluteFill>
  );
};