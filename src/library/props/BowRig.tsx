import React from 'react';
import * as THREE from 'three';
import {useCurrentFrame, useVideoConfig} from 'remotion';
import {DetachableProp, Vec3Tuple, clamp} from '../physics';

/**
 * BowRig — 3-Pin Bowstring + Double Delink (Rule 4).
 *
 *  - 2 FIXED pins at the bow tips (`topTip`, `bottomTip`);
 *  - 1 MOVABLE pin, the `nockPin`, on the string;
 *  - the string is drawn as 2 dynamic segments (`topTip → nock` and
 *    `bottomTip → nock`) so pulling the nock back stretches it into a `<` V.
 *
 * At `releaseFrame` a DOUBLE DELINK fires:
 *   1. the ARROW delinks off the nockPin and flies to `target`
 *      (world-coordinate handoff via <DetachableProp>);
 *   2. the draw hand (the character's right arm, bound by the scene from
 *      `state.handWorld` through the two-bone IK reach guard) RECOILS off the
 *      string — `recoil` eases 0→1 with a damped overshoot.
 *   After release the nockPin rings with a damped sine twang
 *   `sin(t·45)·exp(−t·8)` so the string visibly vibrates.
 *
 * Everything is a pure function of the Remotion frame (Rule 1): no useFrame.
 * `angle`/`mid` are radians / local units.
 */

export interface BowSolveOptions {
  frame: number;
  fps: number;
  /** Bow centre in world space (the string's rest plane passes through it). */
  position: Vec3Tuple;
  scale?: number;
  /** +1 draws toward −x, −1 mirrors the whole rig. */
  facing?: 1 | -1;
  /** Bow height (tip to tip). */
  length?: number;
  /** How far the belly bulges toward the target (+x local). */
  belly?: number;
  /** Frame the archer starts pulling the string. */
  drawStartFrame?: number;
  releaseFrame: number;
  /** Nock pull-back at full draw (local units). */
  maxDraw?: number;
  /** Amplitude of the post-release string vibration. */
  twangAmp?: number;
  label?: string;
  log?: boolean;
}

export interface LocalSegment {
  mid: Vec3Tuple;
  /** Radians, Z rotation. */
  angle: number;
  len: number;
}

export interface BowState {
  /** 0 → 1 pull-back progress (eased). */
  draw: number;
  released: boolean;
  /** Signed local nock-x vibration after release. */
  twang: number;
  nockLocal: Vec3Tuple;
  nockWorld: Vec3Tuple;
  topTipLocal: Vec3Tuple;
  bottomTipLocal: Vec3Tuple;
  topTipWorld: Vec3Tuple;
  bottomTipWorld: Vec3Tuple;
  /** Grip handle (belly) — the LEFT hand holds this. */
  gripLocal: Vec3Tuple;
  gripWorld: Vec3Tuple;
  upperString: LocalSegment;
  lowerString: LocalSegment;
  /** World target for the character's right (draw) hand. */
  handWorld: Vec3Tuple;
  /** 0 → 1 hand recoil after release. */
  recoil: number;
  warnings: string[];
}

const dist3 = (a: Vec3Tuple, b: Vec3Tuple): number =>
  Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

const toSegment = (a: Vec3Tuple, b: Vec3Tuple): LocalSegment => {
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  return {
    mid: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2],
    angle: Math.atan2(dy, dx),
    len: Math.hypot(dx, dy),
  };
};

/** Pure per-frame bow solver (Rule 4). Scenes call it to bind the draw hand. */
export function solveBowRig(opts: BowSolveOptions): BowState {
  const {frame, fps, position} = opts;
  const scale = opts.scale ?? 1;
  const facing = opts.facing ?? 1;
  const length = opts.length ?? 1.7;
  const belly = opts.belly ?? 0.18;
  const drawStartFrame = opts.drawStartFrame ?? 0;
  const releaseFrame = opts.releaseFrame;
  const maxDraw = opts.maxDraw ?? 0.55;
  const twangAmp = opts.twangAmp ?? 0.12;
  const half = length / 2;
  const warnings: string[] = [];

  let draw = 0;
  if (frame >= drawStartFrame && frame < releaseFrame) {
    const u = clamp(
      (frame - drawStartFrame) / Math.max(1, releaseFrame - drawStartFrame),
      0,
      1,
    );
    draw = u * u * (3 - 2 * u); // smoothstep ease
  }

  const released = frame >= releaseFrame;
  let twang = 0;
  if (released) {
    const t = (frame - releaseFrame) / fps; // seconds
    twang = Math.sin(t * 45) * Math.exp(-t * 8) * twangAmp;
  }

  const nockLocal: Vec3Tuple = [-draw * maxDraw + twang, 0, 0];
  const topTipLocal: Vec3Tuple = [0, half, 0];
  const bottomTipLocal: Vec3Tuple = [0, -half, 0];
  const gripLocal: Vec3Tuple = [belly * 0.5, 0, 0];

  const toWorld = (l: Vec3Tuple): Vec3Tuple => [
    position[0] + facing * scale * l[0],
    position[1] + scale * l[1],
    position[2] + scale * l[2],
  ];

  let handWorld: Vec3Tuple;
  let recoil = 0;
  if (!released) {
    handWorld = toWorld(nockLocal);
  } else {
    const t = (frame - releaseFrame) / fps;
    recoil = 1 - Math.exp(-t * 10);
    const osc = Math.sin(t * 30) * Math.exp(-t * 7) * 0.08;
    const releaseWorld = toWorld([-maxDraw, 0, 0]); // full-draw hand position
    handWorld = [
      releaseWorld[0] - facing * (0.3 * recoil) + facing * osc,
      releaseWorld[1] + 0.2 * recoil,
      releaseWorld[2],
    ];
  }

  return {
    draw,
    released,
    twang,
    nockLocal,
    nockWorld: toWorld(nockLocal),
    topTipLocal,
    bottomTipLocal,
    topTipWorld: toWorld(topTipLocal),
    bottomTipWorld: toWorld(bottomTipLocal),
    gripLocal,
    gripWorld: toWorld(gripLocal),
    upperString: toSegment(topTipLocal, nockLocal),
    lowerString: toSegment(bottomTipLocal, nockLocal),
    handWorld,
    recoil,
    warnings,
  };
}

export interface BowRigProps {
  position?: Vec3Tuple;
  scale?: number;
  facing?: 1 | -1;
  length?: number;
  belly?: number;
  drawStartFrame?: number;
  releaseFrame: number;
  /** World target the arrow flies toward. */
  target: Vec3Tuple;
  /** World units travelled per frame after release. */
  arrowSpeed?: number;
  arrowLength?: number;
  maxDraw?: number;
  twangAmp?: number;
  showDebugHud?: boolean;
  label?: string;
}

const StringSegment: React.FC<{seg: LocalSegment; z: number}> = ({seg, z}) => (
  <mesh position={[seg.mid[0], seg.mid[1], z]} rotation={[0, 0, seg.angle]}>
    <planeGeometry args={[seg.len, 0.014]} />
    <meshBasicMaterial color="#eef2f7" toneMapped={false} />
  </mesh>
);

const ArrowBody: React.FC<{length: number}> = ({length}) => (
  <>
    <mesh>
      <planeGeometry args={[length, 0.055]} />
      <meshBasicMaterial color="#d8b072" toneMapped={false} />
    </mesh>
    {/* head */}
    <mesh position={[length / 2 + 0.1, 0, 0.01]} rotation={[0, 0, -Math.PI / 2]}>
      <circleGeometry args={[0.11, 3]} />
      <meshBasicMaterial color="#eef2f7" toneMapped={false} />
    </mesh>
    {/* fletching */}
    <mesh position={[-length / 2 + 0.08, 0.075, 0.01]} rotation={[0, 0, 0.5]}>
      <circleGeometry args={[0.095, 3]} />
      <meshBasicMaterial color="#e2564a" toneMapped={false} />
    </mesh>
    <mesh position={[-length / 2 + 0.08, -0.075, 0.01]} rotation={[0, 0, -0.5]}>
      <circleGeometry args={[0.095, 3]} />
      <meshBasicMaterial color="#e2564a" toneMapped={false} />
    </mesh>
  </>
);

export const BowRig: React.FC<BowRigProps> = ({
  position = [0, 0, 0],
  scale = 1,
  facing = 1,
  length = 1.7,
  belly = 0.18,
  drawStartFrame = 0,
  releaseFrame,
  target,
  arrowSpeed = 0.55,
  arrowLength = 0.7,
  maxDraw = 0.55,
  twangAmp = 0.12,
  showDebugHud = false,
  label = 'bow',
}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();

  const solve = (f: number = frame): BowState =>
    solveBowRig({
      frame: f,
      fps,
      position,
      scale,
      facing,
      length,
      drawStartFrame,
      releaseFrame,
      maxDraw,
      twangAmp,
      label,
    });

  const state = solve(frame);

  const bowGeometry = React.useMemo(() => {
    const half = length / 2;
    const curve = new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(0, half, 0),
      new THREE.Vector3(belly, 0, 0),
      new THREE.Vector3(0, -half, 0),
    );
    return new THREE.TubeGeometry(curve, 28, 0.038, 8, false);
  }, [length, belly]);

  const arrowFlight = (elapsed: number, launch: Vec3Tuple) => {
    const dx = target[0] - launch[0];
    const dy = target[1] - launch[1];
    const dz = target[2] - launch[2];
    const full = Math.hypot(dx, dy, dz) || 1e-6;
    const dir: Vec3Tuple = [dx / full, dy / full, dz / full];
    const travelled = Math.min(arrowSpeed * elapsed, full);
    return {
      pos: [
        launch[0] + dir[0] * travelled,
        launch[1] + dir[1] * travelled,
        launch[2] + dir[2] * travelled,
      ] as Vec3Tuple,
      angle: Math.atan2(dir[1], dir[0]),
    };
  };

  return (
    <>
      <group position={position} scale={[facing * scale, scale, scale]}>
        <mesh geometry={bowGeometry}>
          <meshBasicMaterial color="#7b4a24" toneMapped={false} />
        </mesh>
        {/* grip */}
        <mesh position={[belly * 0.5, 0, 0]}>
          <planeGeometry args={[0.12, 0.34]} />
          <meshBasicMaterial color="#3a2418" toneMapped={false} />
        </mesh>
        {/* tip pins */}
        {[length / 2, -length / 2].map((y) => (
          <mesh key={y} position={[0, y, 0.01]}>
            <circleGeometry args={[0.05, 18]} />
            <meshBasicMaterial color="#ffd166" toneMapped={false} />
          </mesh>
        ))}
        {/* two dynamic string segments: topTip → nock and bottomTip → nock */}
        <StringSegment seg={state.upperString} z={0.06} />
        <StringSegment seg={state.lowerString} z={0.06} />
        {/* movable nock pin — vibrates after release */}
        <mesh position={[state.nockLocal[0], state.nockLocal[1], 0.07]}>
          <circleGeometry args={[0.045, 16]} />
          <meshBasicMaterial color="#ff5d8f" toneMapped={false} />
        </mesh>
      </group>

      {/* the arrow — delinks off the nock at releaseFrame, flies to target */}
      <DetachableProp
        label={`${label}:arrow`}
        attachTo={(f) => ({pos: solve(f).nockWorld, angle: 0})}
        releaseFrame={releaseFrame}
        flightFn={arrowFlight}
      >
        <ArrowBody length={arrowLength} />
      </DetachableProp>

      {showDebugHud && (
        <>
          <mesh position={state.nockWorld}>
            <circleGeometry args={[0.05, 12]} />
            <meshBasicMaterial color="#5dff9b" depthWrite={false} toneMapped={false} />
          </mesh>
          <mesh position={state.handWorld}>
            <ringGeometry args={[0.06, 0.09, 16]} />
            <meshBasicMaterial color="#5db4ff" depthWrite={false} toneMapped={false} />
          </mesh>
        </>
      )}
    </>
  );
};

export {dist3};
export default BowRig;
