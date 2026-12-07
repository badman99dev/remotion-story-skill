import React from 'react';
import {useCurrentFrame} from 'remotion';

/**
 * BaseHero — reusable rigged character (Rule 3: 3-joint FK pin chains).
 *
 * Arm : shoulder -> elbow -> wrist -> hand
 * Leg : hip      -> knee  -> ankle -> foot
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
}

const UPPER_LEN = 0.55;
const FORE_LEN = 0.5;
const HAND_LEN = 0.24;
const THIGH_LEN = 0.7;
const SHIN_LEN = 0.62;
const FOOT_LEN = 0.34;
const FOOT_H = 0.14;

const SKIN = '#f2c79b';
const SHIRT = '#e07b39';
const PANTS = '#1e293b';
const HAIR = '#2a1a12';
const SHOE = '#0f172a';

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
  showPins: boolean;
  handChild?: React.ReactNode;
}> = ({side, shoulder, elbow, wrist, showPins, handChild}) => (
  <group position={[side * 0.62, 0.55, 0.1]} rotation={[0, 0, shoulder]}>
    <mesh position={[0, -UPPER_LEN / 2, 0]}>
      <planeGeometry args={[0.24, UPPER_LEN]} />
      <meshBasicMaterial color={SHIRT} />
    </mesh>
    {showPins && <Pin />}
    <group position={[0, -UPPER_LEN, 0.05]} rotation={[0, 0, elbow]}>
      <mesh position={[0, -FORE_LEN / 2, 0]}>
        <planeGeometry args={[0.21, FORE_LEN]} />
        <meshBasicMaterial color={SHIRT} />
      </mesh>
      {showPins && <Pin />}
      <group position={[0, -FORE_LEN, 0.05]} rotation={[0, 0, wrist]}>
        <mesh position={[0, -HAND_LEN / 2, 0]}>
          <planeGeometry args={[0.23, HAND_LEN]} />
          <meshBasicMaterial color={SKIN} />
        </mesh>
        {showPins && <Pin />}
        {handChild}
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
}> = ({side, hip, knee, ankle, showPins}) => (
  <group position={[side * 0.3, -0.75, side === -1 ? 0.05 : 0.12]} rotation={[0, 0, hip]}>
    <mesh position={[0, -THIGH_LEN / 2, 0]}>
      <planeGeometry args={[0.3, THIGH_LEN]} />
      <meshBasicMaterial color={PANTS} />
    </mesh>
    {showPins && <Pin />}
    <group position={[0, -THIGH_LEN, 0.05]} rotation={[0, 0, knee]}>
      <mesh position={[0, -SHIN_LEN / 2, 0]}>
        <planeGeometry args={[0.26, SHIN_LEN]} />
        <meshBasicMaterial color={PANTS} />
      </mesh>
      {showPins && <Pin />}
      <group position={[0, -SHIN_LEN, 0.05]} rotation={[0, 0, ankle]}>
        <mesh position={[FOOT_LEN / 3, -FOOT_H / 2, 0]}>
          <planeGeometry args={[FOOT_LEN, FOOT_H]} />
          <meshBasicMaterial color={SHOE} />
        </mesh>
        {showPins && <Pin />}
      </group>
    </group>
  </group>
);

/* ------------------------------------------------------------------ *
 * Pose solver — pure function of (action, frame). All 12 joints.
 * ------------------------------------------------------------------ */
interface Pose {
  hipL: number; hipR: number;
  kneeL: number; kneeR: number;
  ankleL: number; ankleR: number;
  shL: number; elL: number; wrL: number;
  shR: number; elR: number; wrR: number;
  bob: number; lean: number; head: number;
}

const walkPose = (frame: number): Pose => {
  const ph = frame * 0.11;
  const w = Math.sin(ph);
  const hipL = 0.18 * w;
  const hipR = -0.18 * w;
  const kneeL = -(0.12 + 0.5 * Math.max(0, Math.sin(ph + 0.9)));
  const kneeR = 0.12 + 0.5 * Math.max(0, Math.sin(ph + Math.PI + 0.9));
  return {
    hipL, hipR, kneeL, kneeR,
    ankleL: -(hipL + kneeL) * 0.85,
    ankleR: -(hipR + kneeR) * 0.85,
    shL: -0.32 * w, elL: -0.28 - 0.12 * w, wrL: 0.1 * Math.sin(ph * 2),
    shR: 0.5 * w, elR: -0.3 + 0.15 * w, wrR: 0.1 * Math.sin(ph * 2 + 1),
    bob: Math.abs(Math.sin(ph)) * 0.05,
    lean: 0.02 * w,
    head: 0.05 * Math.sin(ph * 2),
  };
};

const idlePose = (frame: number): Pose => {
  const ph = frame * 0.05;
  const kneeL = -0.06;
  const kneeR = 0.06;
  return {
    hipL: 0, hipR: 0, kneeL, kneeR,
    ankleL: -(kneeL) * 0.85,
    ankleR: -(kneeR) * 0.85,
    shL: -0.06 + 0.02 * Math.sin(ph), elL: -0.2, wrL: 0.03 * Math.sin(ph * 1.7),
    shR: 0.06 - 0.02 * Math.sin(ph), elR: 0.2, wrR: 0.03 * Math.sin(ph * 1.7 + 1),
    bob: 0.02 * Math.sin(frame * 0.12),
    lean: 0,
    head: 0.03 * Math.sin(frame * 0.09),
  };
};

const wavePose = (frame: number): Pose => {
  const ph = frame * 0.12;
  const wave = Math.sin(ph);
  const kneeL = -0.05;
  const kneeR = 0.05;
  return {
    hipL: 0, hipR: 0, kneeL, kneeR,
    ankleL: -(kneeL) * 0.85,
    ankleR: -(kneeR) * 0.85,
    shL: -0.08 + 0.02 * Math.sin(ph * 0.5), elL: -0.18, wrL: 0.02 * Math.sin(ph),
    shR: 2.45 + 0.2 * wave, elR: 0.5 + 0.3 * Math.sin(ph + 0.7), wrR: 0.25 * Math.sin(ph * 2),
    bob: 0.02 * Math.sin(frame * 0.12),
    lean: 0,
    head: 0.04 * Math.sin(ph),
  };
};

const solvePose = (action: CharacterProps['action'], frame: number): Pose =>
  action === 'walk' ? walkPose(frame) : action === 'wave' ? wavePose(frame) : idlePose(frame);

export const BaseHero: React.FC<CharacterProps> = ({
  position = [0, 0, 0],
  scale = 1,
  action = 'idle',
  expression = 'neutral',
  facing = 1,
  heldItem = null,
  showPins = false,
}) => {
  const frame = useCurrentFrame();
  const p = solvePose(action, frame);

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
      <group position={[0, p.bob, 0]} rotation={[0, 0, p.lean]}>
        {/* torso */}
        <mesh>
          <planeGeometry args={[1.0, 1.5]} />
          <meshBasicMaterial color={SHIRT} />
        </mesh>

        {/* head — neck pin */}
        <group position={[0, 0.78, 0.05]} rotation={[0, 0, p.head]}>
          <mesh position={[0, 0.36, 0]}>
            <circleGeometry args={[0.44, 48]} />
            <meshBasicMaterial color={SKIN} />
          </mesh>
          <mesh position={[0, 0.5, 0.02]}>
            <circleGeometry args={[0.45, 48, Math.PI * 0.15, Math.PI * 0.95]} />
            <meshBasicMaterial color={HAIR} />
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

        <Arm side={-1} shoulder={p.shL} elbow={p.elL} wrist={p.wrL} showPins={showPins} />
        <Arm side={1} shoulder={p.shR} elbow={p.elR} wrist={p.wrR} showPins={showPins} handChild={held} />
        <Leg side={-1} hip={p.hipL} knee={p.kneeL} ankle={p.ankleL} showPins={showPins} />
        <Leg side={1} hip={p.hipR} knee={p.kneeR} ankle={p.ankleR} showPins={showPins} />
      </group>
    </group>
  );
};