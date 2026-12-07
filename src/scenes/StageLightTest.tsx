import React from 'react';
import {ThreeCanvas} from '@remotion/three';
import {AbsoluteFill, Sequence, useCurrentFrame, useVideoConfig} from 'remotion';
import * as THREE from 'three';
import {
  BaseHero,
  CameraRig,
  ContactShadow,
  LIGHT_WARNING,
  StageLight,
  resolveStageLight,
  solveHeroRig,
  useSilhouetteDepthMaterial,
} from '../library';

/**
 * StageLightTest — proves Rule 7 (Folk-Puppet theater lighting):
 *  - the key light is requested at yaw 34° / elevation 4° / Z 18 (all illegal)
 *    and <StageLight> clamps it into the frontal cone (12° / 10° / 15) + warns;
 *  - cutouts cast real soft silhouettes onto the lit diorama wall (the tree uses
 *    a MeshDepthMaterial with alphaTest 0.5, not a rectangle);
 *  - a soft radial contact shadow sits at floorY + 0.02 under each pair of feet
 *    and scales with the walker's pelvis bounce.
 */

const FLOOR_Y = -2.2;
const WALL_Z = -5;
const HERO_A: [number, number, number] = [-0.55, 0, 0.25];
const HERO_B: [number, number, number] = [1.5, 0, 0.25];

/** Illegal light pose on purpose — the component must clamp it. */
const REQUESTED = {yawDeg: 34, elevationDeg: 4, z: 18};

/* --------------------------- alpha-cutout tree ---------------------------- */
const TreeCutout: React.FC = () => {
  const texture = React.useMemo(() => {
    const c = document.createElement('canvas');
    c.width = 128;
    c.height = 192;
    const ctx = c.getContext('2d');
    if (ctx) {
      ctx.clearRect(0, 0, 128, 192);
      ctx.fillStyle = '#4a2c17';
      ctx.fillRect(56, 96, 16, 96); // trunk
      ctx.fillStyle = '#2f6b3a';
      ctx.beginPath();
      ctx.arc(64, 74, 52, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#3d8447';
      ctx.beginPath();
      ctx.arc(40, 96, 34, 0, Math.PI * 2);
      ctx.arc(92, 92, 36, 0, Math.PI * 2);
      ctx.fill();
    }
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }, []);

  const depthMaterial = useSilhouetteDepthMaterial(texture);

  return (
    <mesh
      position={[-2.5, FLOOR_Y + 1.05, -0.9]}
      castShadow
      customDepthMaterial={depthMaterial}
    >
      <planeGeometry args={[1.4, 2.1]} />
      <meshBasicMaterial map={texture} transparent alphaTest={0.5} toneMapped={false} shadowSide={THREE.DoubleSide} />
    </mesh>
  );
};

const WalkerShadow: React.FC = () => {
  const frame = useCurrentFrame();
  const {pose} = solveHeroRig('walk', frame);
  const bounce = Math.min(1, Math.max(0, -pose.bob / 0.055));
  return (
    <ContactShadow x={HERO_A[0]} y={FLOOR_Y} z={HERO_A[2] + 0.05} radius={0.6} bounce={bounce} />
  );
};

/* ===================== Part 1 — WorldStage (NO camera) ===================== */
const WorldStage: React.FC = () => (
  <>
    <StageLight
      aim={[0, FLOOR_Y + 0.4, WALL_Z]}
      yawDeg={REQUESTED.yawDeg}
      elevationDeg={REQUESTED.elevationDeg}
      z={REQUESTED.z}
    />

    {/* diorama wall — receives the theater shadows */}
    <mesh position={[0, 0, WALL_Z]} receiveShadow>
      <planeGeometry args={[40, 24]} />
      <meshStandardMaterial color="#e8cfa8" roughness={1} metalness={0} />
    </mesh>

    {/* lit stage floor */}
    <mesh position={[0, FLOOR_Y, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
      <planeGeometry args={[40, 24]} />
      <meshStandardMaterial color="#c98a4b" roughness={1} metalness={0} />
    </mesh>

    <TreeCutout />

    <Sequence from={0} layout="none">
      <BaseHero position={HERO_A} action="walk" expression="happy" castShadow />
    </Sequence>
    <Sequence from={0} layout="none">
      <BaseHero position={HERO_B} action="wave" expression="happy" facing={-1} castShadow />
    </Sequence>

    <ContactShadow x={HERO_B[0]} y={FLOOR_Y} z={HERO_B[2] + 0.05} radius={0.6} bounce={0.15} />
    <WalkerShadow />
  </>
);

/* ================== Part 2 — CameraDirector (record pass) ================= */
const CameraDirector: React.FC = () => (
  <CameraRig
    mode="2.5d"
    preset="pan"
    zoom={[11, 10.6, 9.8]}
    lookY={[-0.9, -0.9, -0.7]}
    panX={[0.15, 0.1, 0.6]}
    enableCollisionGuard={false}
  />
);

/* ------------------------------- on-screen log ---------------------------- */
const LightHud: React.FC = () => {
  const resolved = resolveStageLight({...REQUESTED, log: false});
  const lines = [
    '[light] warm ambient #fff5e4 ×0.65 + frontal key #ffe4b5 ×1.2',
    `[cone]  yaw ${resolved.yawDeg}° · elevation ${resolved.elevationDeg}° · Z +${resolved.z}`,
    `[clamp] yaw ${resolved.clampedYaw ? 'YES' : 'no'} · elev ${resolved.clampedElevation ? 'YES' : 'no'} · Z ${resolved.clampedZ ? 'YES' : 'no'}`,
    ...(resolved.warnings.length ? [LIGHT_WARNING] : []),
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
        background: 'rgba(20,10,4,0.72)',
        color: '#ffe4b5',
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

export interface StageLightTestProps {
  /** Debug overlay (light cone + clamp state). Default false. */
  showDebugHud?: boolean;
}

export const StageLightTest: React.FC<StageLightTestProps> = ({showDebugHud = false}) => {
  const {width, height} = useVideoConfig();
  return (
    <AbsoluteFill style={{background: '#e8cfa8'}}>
      <ThreeCanvas width={width} height={height} shadows="soft" style={{backgroundColor: '#e8cfa8'}}>
        <WorldStage />
        <CameraDirector />
      </ThreeCanvas>
      {showDebugHud && <LightHud />}
    </AbsoluteFill>
  );
};