import React from 'react';
import * as THREE from 'three';
import {useCurrentFrame} from 'remotion';
import {
  ChildLock,
  clamp,
  degToRad,
  radToDeg,
  solveBoneChain,
  solveTwoBoneIKRig,
} from '../physics';

/**
 * BaseHero — reusable rigged character (Rule 3: 3-joint FK pin chains).
 *
 * Arm : shoulder -> elbow -> wrist -> hand
 * Leg : hip      -> knee  -> ankle -> foot
 *
 * Every joint is solved through `solveBoneChain` with Blender-style
 * PARENT-CONTROLLED CHILD LOCKS (Rule 4):
 *   shoulder locks elbow to [0°, 145°]
 *   hip      locks knee  to [-140°, 0°]
 *   knee     stabilises the ankle in WORLD space during ground contact
 *            (heel-to-toe foot roll, shoe stays flat on the floor)
 *
 * Every motion is a pure function of the Remotion frame (Rule 1). No useFrame.
 */

export interface CharacterProps {
  position?: [number, number, number];
  scale?: number;
  action?: 'idle' | 'walk' | 'wave';
  expression?: 'neutral' | 'happy' | 'angry' | 'sad' | 'surprised';
  facing?: 1 | -1;
  heldItem?: string | null;
  showPins?: boolean;
  /** Optional right-hand IK target in pelvis space (see solveHeroArmIK). */
  ikTarget?: [number, number];
  /** Allow subtle 1.15× stretch when the IK target is out of reach. */
  ikAllowStretch?: boolean;
  /** Cast theater shadows (Rule 7 — requires <ThreeCanvas shadows>). */
  castShadow?: boolean;
}

const UPPER_LEN = 0.55;
const FORE_LEN = 0.5;
const HAND_LEN = 0.24;
const THIGH_LEN = 0.7;
const SHIN_LEN = 0.62;
const FOOT_LEN = 0.34;
const FOOT_H = 0.14;

/** Pelvis sits here inside the character group (hips hinge point). */
export const HERO_PELVIS_Y = 0.75;
const PELVIS_Y = HERO_PELVIS_Y;
const SHOULDER: [number, number] = [0.62, 1.3];

const SKIN = '#f2c79b';
const SHIRT = '#e07b39';
const PANTS = '#1e293b';
const HAIR = '#2a1a12';
const SHOE = '#0f172a';

/* ---------------------------- child locks (Rule 4) ------------------------ */

const SHOULDER_ELBOW_LOCK: ChildLock = {minDeg: 0, maxDeg: 145, mode: 'free'};
const ELBOW_WRIST_LOCK: ChildLock = {minDeg: -20, maxDeg: 60, mode: 'free'};
const HIP_KNEE_LOCK: ChildLock = {minDeg: -140, maxDeg: 0, mode: 'free'};
const PLANTED_ANKLE: ChildLock = {
  minDeg: -45,
  maxDeg: 45,
  mode: 'worldStabilize',
  worldTargetDeg: 0,
};

/** Glowing debug pin at the joint origin (Rule 3). */
const Pin: React.FC = () => (
  <>
    <mesh position={[0, 0, 0.05]} renderOrder={50}>
      <circleGeometry args={[0.055, 24]} />
      <meshBasicMaterial color="#ffe066" depthWrite={false} toneMapped={false} />
    </mesh>
    <mesh position={[0, 0, 0.06]} renderOrder={51}>
      <circleGeometry args={[0.028, 20]} />
      <meshBasicMaterial color="#ff3b30" depthWrite={false} toneMapped={false} />
    </mesh>
  </>
);

const Arm: React.FC<{
  side: -1 | 1;
  shoulder: number;
  elbow: number;
  wrist: number;
  stretch?: number;
  showPins: boolean;
  handChild?: React.ReactNode;
  castShadow?: boolean;
}> = ({side, shoulder, elbow, wrist, stretch = 1, showPins, handChild, castShadow = false}) => (
  <group position={[side * SHOULDER[0], SHOULDER[1], 0.1]} rotation={[0, 0, shoulder]}>
    <group scale={[1, stretch, 1]}>
      <mesh position={[0, -UPPER_LEN / 2, 0]} castShadow={castShadow}>
        <planeGeometry args={[0.24, UPPER_LEN]} />
        <meshBasicMaterial color={SHIRT} shadowSide={THREE.DoubleSide} />
      </mesh>
      {showPins && <Pin />}
      <group position={[0, -UPPER_LEN, 0.05]} rotation={[0, 0, elbow]}>
        <mesh position={[0, -FORE_LEN / 2, 0]} castShadow={castShadow}>
          <planeGeometry args={[0.21, FORE_LEN]} />
          <meshBasicMaterial color={SHIRT} shadowSide={THREE.DoubleSide} />
        </mesh>
        {showPins && <Pin />}
        <group position={[0, -FORE_LEN, 0.05]} rotation={[0, 0, wrist]}>
          <mesh position={[0, -HAND_LEN / 2, 0]} castShadow={castShadow}>
            <planeGeometry args={[0.23, HAND_LEN]} />
            <meshBasicMaterial color={SKIN} shadowSide={THREE.DoubleSide} />
          </mesh>
          {showPins && <Pin />}
          {handChild}
        </group>
      </group>
    </group>
  </group>
);

const Leg: React.FC<{
  side: -1 | 1;
  hip: number;
  knee: number;
  ankle: number;
  showPins: boolean;
  castShadow?: boolean;
}> = ({side, hip, knee, ankle, showPins, castShadow = false}) => (
  <group position={[side * 0.3, 0, side === -1 ? 0.05 : 0.12]} rotation={[0, 0, hip]}>
    <mesh position={[0, -THIGH_LEN / 2, 0]} castShadow={castShadow}>
      <planeGeometry args={[0.3, THIGH_LEN]} />
      <meshBasicMaterial color={PANTS} shadowSide={THREE.DoubleSide} />
    </mesh>
    {showPins && <Pin />}
    <group position={[0, -THIGH_LEN, 0.05]} rotation={[0, 0, knee]}>
      <mesh position={[0, -SHIN_LEN / 2, 0]} castShadow={castShadow}>
        <planeGeometry args={[0.26, SHIN_LEN]} />
        <meshBasicMaterial color={PANTS} shadowSide={THREE.DoubleSide} />
      </mesh>
      {showPins && <Pin />}
      <group position={[0, -SHIN_LEN, 0.05]} rotation={[0, 0, ankle]}>
        <mesh position={[FOOT_LEN / 3, -FOOT_H / 2, 0]} castShadow={castShadow}>
          <planeGeometry args={[FOOT_LEN, FOOT_H]} />
          <meshBasicMaterial color={SHOE} shadowSide={THREE.DoubleSide} />
        </mesh>
        {showPins && <Pin />}
      </group>
    </group>
  </group>
);

/* ------------------------------------------------------------------ *
 * Pose solver — pure function of (action, frame). All 12 joints.
 * Angles below are the FINAL local radians after the child-lock pass.
 * ------------------------------------------------------------------ */
export interface Pose {
  hipL: number; hipR: number;
  kneeL: number; kneeR: number;
  ankleL: number; ankleR: number;
  shL: number; elL: number; wrL: number;
  shR: number; elR: number; wrR: number;
  bob: number;
  swayX: number;
  lean: number;
  head: number;
  stanceL: boolean;
  stanceR: boolean;
  footWorldL: number;
  footWorldR: number;
  elbowDegL: number;
  elbowDegR: number;
  /** Right-arm bone stretch from the IK reach guard (1 = none). */
  stretchR: number;
}

export interface HeroRigResult {
  pose: Pose;
  warnings: string[];
}

interface RawLeg {
  hipDeg: number;
  kneeDeg: number;
  ankleDeg: number;
  ankleLock: ChildLock;
  stance: boolean;
}

interface RawArm {
  shoulderDeg: number;
  elbowDeg: number;
  wristDeg: number;
}

const solveLeg = (side: 'L' | 'R', raw: RawLeg, warnings: string[]) => {
  const res = solveBoneChain([
    {name: `hip${side}`, angleDeg: raw.hipDeg, childLock: HIP_KNEE_LOCK},
    {name: `knee${side}`, parent: `hip${side}`, angleDeg: raw.kneeDeg, childLock: raw.ankleLock},
    {name: `ankle${side}`, parent: `knee${side}`, angleDeg: raw.ankleDeg},
  ]);
  warnings.push(...res.warnings);
  return {
    hip: degToRad(res.world[`hip${side}`].localDeg),
    knee: degToRad(res.world[`knee${side}`].localDeg),
    ankle: degToRad(res.world[`ankle${side}`].localDeg),
    footWorldDeg: res.world[`ankle${side}`].worldDeg,
    stance: raw.stance,
  };
};

const solveArm = (side: 'L' | 'R', raw: RawArm, warnings: string[]) => {
  const res = solveBoneChain([
    {name: `shoulder${side}`, angleDeg: raw.shoulderDeg, childLock: SHOULDER_ELBOW_LOCK},
    {name: `elbow${side}`, parent: `shoulder${side}`, angleDeg: raw.elbowDeg, childLock: ELBOW_WRIST_LOCK},
    {name: `wrist${side}`, parent: `elbow${side}`, angleDeg: raw.wristDeg},
  ]);
  warnings.push(...res.warnings);
  return {
    sh: degToRad(res.world[`shoulder${side}`].localDeg),
    el: degToRad(res.world[`elbow${side}`].localDeg),
    wr: degToRad(res.world[`wrist${side}`].localDeg),
    elbowDeg: res.world[`elbow${side}`].localDeg,
  };
};

/* ------------------------------- walk cycle ------------------------------- */

const STRIDE_PHASE = 0.15;

/**
 * One leg of a weight-shift walk.
 *  - hip swings the thigh ±26°;
 *  - knee flexes up to ~62° during swing (locked to [-140°, 0°] by the hip);
 *  - ankle is WORLD-STABILISED during contact and rolls heel (+10°) → toe (−20°);
 *  - during swing the ankle is free with a slight toe-up clearance.
 */
const walkLeg = (p: number): RawLeg => {
  const c = Math.cos(p);
  const s = Math.sin(p);
  const stance = c <= 0.05;
  const swingAmt = Math.max(0, c);

  const hipDeg = 26 * s;
  const kneeDeg = -(4 + 58 * Math.pow(swingAmt, 1.35) + 6 * Math.max(0, -c) * Math.max(0, -s));

  const u = clamp((p - Math.PI / 2) / Math.PI, 0, 1);
  const roll = 10 * Math.max(0, 1 - 3 * u) - 20 * Math.max(0, (u - 0.7) / 0.3);

  return {
    hipDeg,
    kneeDeg,
    ankleDeg: stance ? 0 : clamp(8 - (hipDeg + kneeDeg), -50, 50),
    ankleLock: stance
      ? {minDeg: -45, maxDeg: 45, mode: 'worldStabilize', worldTargetDeg: roll}
      : {minDeg: -50, maxDeg: 50, mode: 'free'},
    stance,
  };
};

export const solveHeroRig = (
  action: CharacterProps['action'],
  frame: number,
  ikTarget?: [number, number],
  ikAllowStretch = false,
): HeroRigResult => {
  const warnings: string[] = [];
  const act = action ?? 'idle';

  const ph = act === 'walk' ? frame * STRIDE_PHASE : frame * (act === 'wave' ? 0.12 : 0.05);
  const s = Math.sin(ph);
  const c = Math.cos(ph);

  const rawLegL: RawLeg =
    act === 'walk'
      ? walkLeg(ph)
      : {
          hipDeg: act === 'wave' ? 2 : 0,
          kneeDeg: -7,
          ankleDeg: 0,
          ankleLock: PLANTED_ANKLE,
          stance: true,
        };
  const rawLegR: RawLeg =
    act === 'walk'
      ? walkLeg(ph + Math.PI)
      : {
          hipDeg: act === 'wave' ? -2 : 0,
          kneeDeg: -7,
          ankleDeg: 0,
          ankleLock: PLANTED_ANKLE,
          stance: true,
        };

  const L = solveLeg('L', rawLegL, warnings);
  const R = solveLeg('R', rawLegR, warnings);

  const rawArmL: RawArm =
    act === 'walk'
      ? {
          shoulderDeg: -22 * s,
          elbowDeg: 20 + 20 * Math.max(0, -Math.sin(ph - 0.35)),
          wristDeg: 5 * Math.sin(2 * ph),
        }
      : {
          shoulderDeg: act === 'wave' ? -5 - 2 * Math.sin(ph * 0.5) : -4 + 2 * Math.sin(ph),
          elbowDeg: act === 'wave' ? 14 : 12,
          wristDeg: 3 * Math.sin(ph * 1.7),
        };
  const rawArmR: RawArm =
    act === 'walk'
      ? {
          shoulderDeg: 22 * s,
          elbowDeg: 20 + 20 * Math.max(0, Math.sin(ph - 0.35)),
          wristDeg: -5 * Math.sin(2 * ph),
        }
      : {
          shoulderDeg: act === 'wave' ? 140 + 10 * s : 4 - 2 * Math.sin(ph),
          elbowDeg: act === 'wave' ? 35 + 15 * Math.sin(ph + 0.7) : 12,
          wristDeg: act === 'wave' ? 10 * Math.sin(ph * 2) : 3 * Math.sin(ph * 1.7 + 1),
        };

  const armL = solveArm('L', rawArmL, warnings);
  const armR = solveArm('R', rawArmR, warnings);

  let shR = armR.sh;
  let elR = armR.el;
  let wrR = armR.wr;
  let elbowDegR = armR.elbowDeg;
  let stretchR = 1;

  if (ikTarget) {
    const ik = solveHeroArmIK(ikTarget, {allowStretch: ikAllowStretch});
    warnings.push(...ik.warnings);
    shR = ik.shoulderRad;
    elR = ik.elbowRad;
    wrR = ik.wristRad;
    elbowDegR = ik.elbowDeg;
    stretchR = ik.stretch;
  }

  const bob =
    act === 'walk' ? -0.055 * (1 - Math.abs(c)) : act === 'wave' ? 0.02 * Math.sin(ph) : 0.02 * Math.sin(ph);
  const swayX = act === 'walk' ? 0.07 * c : 0;
  const lean = act === 'walk' ? 0.06 + 0.015 * Math.sin(2 * ph) : 0;
  const head = act === 'walk' ? -0.05 * Math.sin(2 * ph) : act === 'wave' ? 0.04 * s : 0.03 * Math.sin(frame * 0.09);

  return {
    pose: {
      hipL: L.hip, kneeL: L.knee, ankleL: L.ankle,
      hipR: R.hip, kneeR: R.knee, ankleR: R.ankle,
      shL: armL.sh, elL: armL.el, wrL: armL.wr,
      shR, elR, wrR,
      bob,
      swayX,
      lean,
      head,
      stanceL: L.stance,
      stanceR: R.stance,
      footWorldL: L.footWorldDeg,
      footWorldR: R.footWorldDeg,
      elbowDegL: armL.elbowDeg,
      elbowDegR,
      stretchR,
    },
    warnings,
  };
};

/* ---------------------------- right-arm IK reach -------------------------- */

export interface HeroArmIK {
  shoulderRad: number;
  elbowRad: number;
  wristRad: number;
  stretch: number;
  elbowDeg: number;
  distance: number;
  warnings: string[];
}

/**
 * Right-arm IK toward `target` (pelvis-space, y up). The arm is 1.05 units
 * long; targets beyond that straight-lock (default) or stretch up to 1.15×.
 */
export const solveHeroArmIK = (
  target: [number, number],
  opts: {allowStretch?: boolean} = {},
): HeroArmIK => {
  const warnings: string[] = [];
  const ik = solveTwoBoneIKRig(
    {x: target[0] - SHOULDER[0], y: target[1] - SHOULDER[1]},
    UPPER_LEN,
    FORE_LEN,
    {allowStretch: opts.allowStretch ?? false, label: 'armR'},
  );
  warnings.push(...ik.warnings);

  const chain = solveBoneChain([
    {name: 'shoulderR', angleDeg: radToDeg(ik.shoulderAngle), childLock: SHOULDER_ELBOW_LOCK},
    {name: 'elbowR', parent: 'shoulderR', angleDeg: radToDeg(ik.elbowAngle)},
  ]);
  warnings.push(...chain.warnings);

  return {
    shoulderRad: degToRad(chain.world.shoulderR.localDeg),
    elbowRad: degToRad(chain.world.elbowR.localDeg),
    wristRad: 0,
    stretch: ik.stretch,
    elbowDeg: chain.world.elbowR.localDeg,
    distance: ik.distance,
    warnings,
  };
};

/* -------------------------------- component ------------------------------- */

export const BaseHero: React.FC<CharacterProps> = ({
  position = [0, 0, 0],
  scale = 1,
  action = 'idle',
  expression = 'neutral',
  facing = 1,
  heldItem = null,
  showPins = false,
  ikTarget,
  ikAllowStretch = false,
  castShadow = false,
}) => {
  const frame = useCurrentFrame();
  const rig = solveHeroRig(action, frame, ikTarget, ikAllowStretch);
  const p = rig.pose;

  const mouthRot = expression === 'happy' ? -0.35 : expression === 'sad' ? 0.35 : 0;
  const browTilt = expression === 'angry' ? 0.4 : 0;

  const held = heldItem ? (
    <mesh position={[0, -HAND_LEN - 0.12, 0.06]}>
      <planeGeometry args={[0.14, 0.9]} />
      <meshBasicMaterial color="#8b5a2b" />
    </mesh>
  ) : null;

  return (
    <group position={position} scale={[scale * facing, scale, scale]}>
      {/* pelvis: vertical bounce + lateral weight shift */}
      <group position={[p.swayX, p.bob - PELVIS_Y, 0]}>
        <Leg side={-1} hip={p.hipL} knee={p.kneeL} ankle={p.ankleL} showPins={showPins} castShadow={castShadow} />
        <Leg side={1} hip={p.hipR} knee={p.kneeR} ankle={p.ankleR} showPins={showPins} castShadow={castShadow} />

        {/* torso pivots on the pelvis */}
        <group rotation={[0, 0, p.lean]}>
          <mesh position={[0, PELVIS_Y, 0]} castShadow={castShadow}>
            <planeGeometry args={[1.0, 1.5]} />
            <meshBasicMaterial color={SHIRT} shadowSide={THREE.DoubleSide} />
          </mesh>

          {/* head — neck pin */}
          <group position={[0, PELVIS_Y + 0.78, 0.05]} rotation={[0, 0, p.head]}>
            <mesh position={[0, 0.36, 0]} castShadow={castShadow}>
              <circleGeometry args={[0.44, 48]} />
              <meshBasicMaterial color={SKIN} shadowSide={THREE.DoubleSide} />
            </mesh>
            <mesh position={[0, 0.5, 0.02]} castShadow={castShadow}>
              <circleGeometry args={[0.45, 48, Math.PI * 0.15, Math.PI * 0.95]} />
              <meshBasicMaterial color={HAIR} shadowSide={THREE.DoubleSide} />
            </mesh>
            {[
              [-0.15, 0.38],
              [0.15, 0.38],
            ].map(([ex, ey], i) => (
              <mesh key={i} position={[ex, ey, 0.02]}>
                <circleGeometry args={[0.035, 16]} />
                <meshBasicMaterial color="#1a1a1a" />
              </mesh>
            ))}
            {[
              [-0.15, 0.47],
              [0.15, 0.47],
            ].map(([bx, by], i) => (
              <mesh key={`b${i}`} position={[bx, by, 0.02]} rotation={[0, 0, i === 0 ? browTilt : -browTilt]}>
                <planeGeometry args={[0.12, 0.02]} />
                <meshBasicMaterial color="#3a2418" />
              </mesh>
            ))}
            <mesh position={[0, 0.26, 0.02]} rotation={[0, 0, mouthRot]}>
              <planeGeometry args={[0.13, 0.02]} />
              <meshBasicMaterial color="#7a2e22" />
            </mesh>
            {showPins && <Pin />}
          </group>

          <Arm side={-1} shoulder={p.shL} elbow={p.elL} wrist={p.wrL} showPins={showPins} castShadow={castShadow} />
          <Arm
            side={1}
            shoulder={p.shR}
            elbow={p.elR}
            wrist={p.wrR}
            stretch={p.stretchR}
            showPins={showPins}
            handChild={held}
            castShadow={castShadow}
          />
        </group>
      </group>
    </group>
  );
};