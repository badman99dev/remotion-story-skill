import React, {useMemo} from 'react';
import {ThreeCanvas} from '@remotion/three';
import {useThree} from '@react-three/fiber';
import {
  AbsoluteFill,
  interpolate,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import * as THREE from 'three';
import Matter from 'matter-js';

/* ------------------------------------------------------------------ *
 *  TestLab25D — sandbox for: 2.5D Z-layers + folded/bolted physics + cam
 *  Rule for this file: NO useFrame, NO rAF, NO Date.now. Everything is a
 *  pure function of the Remotion frame.
 * ------------------------------------------------------------------ */

const FRAMES = 150;
const FPS = 30;

/* ============================ MODULE 4 (test) ============================
 * A 3-link pendulum driven by matter-js. matter-js is EVOLVED at module
 * load ONCE (baked) and then only SAMPLED by frame — the one safe pattern
 * for Remotion's parallel renderer. matter y is +down; we flip on draw.
 * ====================================================================== */
function bakePendulum(frames: number, fps: number) {
  const engine = Matter.Engine.create();
  engine.gravity.y = 1;
  const seg = 1.25; // link length in world units
  const startAngleDeg = 40;
  const th = (startAngleDeg * Math.PI) / 180;
  const mk = (i: number) => {
    const d = (i + 1) * seg;
    return Matter.Bodies.circle(Math.sin(th) * d, Math.cos(th) * d, 0.16, {
      frictionAir: 0.002,
      density: 0.004,
    });
  };
  const b0 = mk(0);
  const b1 = mk(1);
  const b2 = mk(2);
  Matter.Composite.add(engine.world, [b0, b1, b2]);
  Matter.Composite.add(engine.world, [
    Matter.Constraint.create({pointA: {x: 0, y: 0}, bodyB: b0, length: seg, stiffness: 1, damping: 0}),
    Matter.Constraint.create({bodyA: b0, bodyB: b1, length: seg, stiffness: 1, damping: 0}),
    Matter.Constraint.create({bodyA: b1, bodyB: b2, length: seg, stiffness: 1, damping: 0}),
  ]);
  const traj: number[][] = [];
  for (let f = 0; f < frames; f++) {
    Matter.Engine.update(engine, 1000 / fps);
    traj.push([b0.position.x, b0.position.y, b1.position.x, b1.position.y, b2.position.x, b2.position.y]);
  }
  return {traj, seg};
}
const PENDULUM = bakePendulum(FRAMES, FPS);
const ANCHOR_Y = 5.6; // three-space y of the pendulum pivot (near top of frame)

/* ---------------------------------------------------------------------- */

const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;

/** Camera test: wide shot -> smooth zoom-in. Driven by useCurrentFrame only. */
const CameraRig: React.FC<{zoomIn: [number, number, number]; lookY: [number, number, number]}> = ({
  zoomIn,
  lookY,
}) => {
  const frame = useCurrentFrame();
  const {camera} = useThree();
  const z = interpolate(frame, [0, 45, 150], zoomIn, clamp);
  const ly = interpolate(frame, [0, 45, 150], lookY, clamp);
  const fov = camera as THREE.PerspectiveCamera;
  if (fov.isPerspectiveCamera) fov.fov = 50; // r3f default is 75 — pin it
  camera.position.set(0, ly * 0.35, z);
  camera.lookAt(0, ly, 0);
  camera.updateProjectionMatrix();
  return null;
};

/** Reusable gradient sky texture (deterministic, no timing). */
const useSkyTexture = () => {
  return useMemo(() => {
    const c = document.createElement('canvas');
    c.width = 16;
    c.height = 256;
    const g = c.getContext('2d')!;
    const grad = g.createLinearGradient(0, 0, 0, 256);
    grad.addColorStop(0, '#0b1430');
    grad.addColorStop(0.55, '#3a2a58');
    grad.addColorStop(1, '#0a1020');
    g.fillStyle = grad;
    g.fillRect(0, 0, 16, 256);
    return new THREE.CanvasTexture(c);
  }, []);
};

const Sky: React.FC = () => {
  const tex = useSkyTexture();
  return (
    <mesh position={[0, 0, -10]}>
      <planeGeometry args={[20, 34]} />
      <meshBasicMaterial map={tex} depthWrite={false} toneMapped={false} />
    </mesh>
  );
};

const Moon: React.FC = () => (
  <mesh position={[2.6, 6.2, -9]}>
    <circleGeometry args={[0.7, 48]} />
    <meshBasicMaterial color="#ffe9b0" depthWrite={false} toneMapped={false} />
  </mesh>
);

/** Mid-ground mountains at z = -4. Every building gets its own 0.05 Z step. */
const Mountains: React.FC = () => (
  <group position={[0, -2.4, -4]}>
    {[
      {x: -3.4, h: 5.4, c: '#1b2a4a'},
      {x: 0.2, h: 7.2, c: '#223254'},
      {x: 3.8, h: 4.6, c: '#182643'},
    ].map((m, i) => (
      <mesh key={i} position={[m.x, 0, i * 0.05]} renderOrder={i}>
        <planeGeometry args={[5, m.h]} />
        <meshBasicMaterial color={m.c} />
      </mesh>
    ))}
    <mesh position={[0, -3.2, 0.2]} renderOrder={10}>
      <planeGeometry args={[22, 4]} />
      <meshBasicMaterial color="#0d1626" />
    </mesh>
  </group>
);

/* ====================== PIN-RIGGED FULL BODY (Rule 3) ======================
 * Every limb is a 3-pin nested <group> chain:
 *   arm  : shoulder -> elbow -> wrist -> hand
 *   leg  : hip      -> knee  -> ankle -> foot
 * Pin marker = glowing dot at the exact joint origin [0, 0, 0.05].
 * ========================================================================= */
const Pin: React.FC = () => (
  <>
    <mesh position={[0, 0, 0.05]} renderOrder={50}>
      <circleGeometry args={[0.06, 24]} />
      <meshBasicMaterial color="#ffe066" depthWrite={false} toneMapped={false} />
    </mesh>
    <mesh position={[0, 0, 0.06]} renderOrder={51}>
      <circleGeometry args={[0.03, 20]} />
      <meshBasicMaterial color="#ff3b30" depthWrite={false} toneMapped={false} />
    </mesh>
  </>
);

const UPPER_LEN = 0.55;
const FORE_LEN = 0.5;
const HAND_LEN = 0.24;
const THIGH_LEN = 0.7;
const SHIN_LEN = 0.62;
const FOOT_LEN = 0.34;
const FOOT_H = 0.14;

const Arm: React.FC<{
  side: -1 | 1;
  shoulder: number;
  elbow: number;
  wrist: number;
}> = ({side, shoulder, elbow, wrist}) => {
  const sx = side * 0.62;
  return (
    <group position={[sx, 0.55, 0.1]} rotation={[0, 0, shoulder]}>
      <mesh position={[0, -UPPER_LEN / 2, 0]}>
        <planeGeometry args={[0.24, UPPER_LEN]} />
        <meshBasicMaterial color="#d96a2c" />
      </mesh>
      <Pin />
      <group position={[0, -UPPER_LEN, 0.02]} rotation={[0, 0, elbow]}>
        <mesh position={[0, -FORE_LEN / 2, 0]}>
          <planeGeometry args={[0.21, FORE_LEN]} />
          <meshBasicMaterial color="#d96a2c" />
        </mesh>
        <Pin />
        <group position={[0, -FORE_LEN, 0.02]} rotation={[0, 0, wrist]}>
          <mesh position={[0, -HAND_LEN / 2, 0]}>
            <planeGeometry args={[0.23, HAND_LEN]} />
            <meshBasicMaterial color="#f2c79b" />
          </mesh>
          <Pin />
        </group>
      </group>
    </group>
  );
};

const Leg: React.FC<{
  side: -1 | 1;
  hip: number;
  knee: number;
  ankle: number;
}> = ({side, hip, knee, ankle}) => {
  const hx = side * 0.3;
  return (
    <group position={[hx, -0.75, side === -1 ? 0.05 : 0.12]} rotation={[0, 0, hip]}>
      <mesh position={[0, -THIGH_LEN / 2, 0]}>
        <planeGeometry args={[0.3, THIGH_LEN]} />
        <meshBasicMaterial color="#1e293b" />
      </mesh>
      <Pin />
      <group position={[0, -THIGH_LEN, 0.02]} rotation={[0, 0, knee]}>
        <mesh position={[0, -SHIN_LEN / 2, 0]}>
          <planeGeometry args={[0.26, SHIN_LEN]} />
          <meshBasicMaterial color="#1e293b" />
        </mesh>
        <Pin />
        <group position={[0, -SHIN_LEN, 0.02]} rotation={[0, 0, ankle]}>
          <mesh position={[FOOT_LEN / 3, -FOOT_H / 2, 0]}>
            <planeGeometry args={[FOOT_LEN, FOOT_H]} />
            <meshBasicMaterial color="#0f172a" />
          </mesh>
          <Pin />
        </group>
      </group>
    </group>
  );
};

/** Full-body character: hip/knee/ankle + shoulder/elbow/wrist all pin-driven. */
const Character: React.FC = () => {
  const frame = useCurrentFrame();
  const phase = frame * 0.11;
  const walk = Math.sin(phase);

  const breathe = Math.sin(frame * 0.12) * 0.03;
  const bob = Math.abs(Math.sin(phase)) * 0.05;

  // legs: alternating swing, knee bends on the forward swing, ankle keeps foot level
  const hipL = 0.18 * walk;
  const hipR = -0.18 * walk;
  const kneeL = -(0.12 + 0.5 * Math.max(0, Math.sin(phase + 0.9)));
  const kneeR = 0.12 + 0.5 * Math.max(0, Math.sin(phase + Math.PI + 0.9));
  const ankleL = -(hipL + kneeL) * 0.85;
  const ankleR = -(hipR + kneeR) * 0.85;

  // left arm swings opposite the left leg; right arm waves above the head
  const shoulderL = -0.32 * walk;
  const elbowL = -0.28 - 0.12 * walk;
  const wristL = 0.1 * Math.sin(phase * 2);

  const wave = Math.sin(phase * 1.6);
  const shoulderR = 2.45 + 0.18 * wave;
  const elbowR = 0.5 + 0.3 * Math.sin(phase * 1.6 + 0.7);
  const wristR = 0.2 * Math.sin(phase * 2.2);

  return (
    <group position={[0, -3.4 + bob, 0]}>
      <group position={[0, breathe, 0]} rotation={[0, 0, 0.02 * walk]}>
        {/* torso */}
        <mesh>
          <planeGeometry args={[1.0, 1.5]} />
          <meshBasicMaterial color="#e07b39" />
        </mesh>

        {/* head — neck pin */}
        <group position={[0, 0.78, 0.05]} rotation={[0, 0, 0.05 * Math.sin(phase * 2)]}>
          <mesh position={[0, 0.36, 0]}>
            <circleGeometry args={[0.44, 48]} />
            <meshBasicMaterial color="#f2c79b" />
          </mesh>
          {/* hair cap */}
          <mesh position={[0, 0.5, 0.02]}>
            <circleGeometry args={[0.45, 48, Math.PI * 0.15, Math.PI * 0.95]} />
            <meshBasicMaterial color="#2a1a12" />
          </mesh>
          {/* eyes */}
          <mesh position={[-0.15, 0.38, 0.02]}>
            <circleGeometry args={[0.035, 16]} />
            <meshBasicMaterial color="#1a1a1a" />
          </mesh>
          <mesh position={[0.15, 0.38, 0.02]}>
            <circleGeometry args={[0.035, 16]} />
            <meshBasicMaterial color="#1a1a1a" />
          </mesh>
          <Pin />
        </group>

        <Arm side={-1} shoulder={shoulderL} elbow={elbowL} wrist={wristL} />
        <Arm side={1} shoulder={shoulderR} elbow={elbowR} wrist={wristR} />
        <Leg side={-1} hip={hipL} knee={kneeL} ankle={ankleL} />
        <Leg side={1} hip={hipR} knee={kneeR} ankle={ankleR} />
      </group>
    </group>
  );
};

/** Pendulum drawn from the baked matter-js trajectory. */
const Pendulum: React.FC = () => {
  const frame = useCurrentFrame();
  const p = PENDULUM.traj[Math.min(frame, FRAMES - 1)];
  const j = [
    [0, ANCHOR_Y],
    [p[0], ANCHOR_Y - p[1]],
    [p[2], ANCHOR_Y - p[3]],
    [p[4], ANCHOR_Y - p[5]],
  ] as [number, number][];

  const Link: React.FC<{a: [number, number]; b: [number, number]}> = ({a, b}) => {
    const dx = b[0] - a[0];
    const dy = b[1] - a[1];
    const len = Math.hypot(dx, dy);
    const mx = (a[0] + b[0]) / 2;
    const my = (a[1] + b[1]) / 2;
    return (
      <mesh position={[mx, my, 0.3]} rotation={[0, 0, Math.atan2(dy, dx)]}>
        <boxGeometry args={[len, 0.09, 0.09]} />
        <meshBasicMaterial color="#ffd479" />
      </mesh>
    );
  };

  return (
    <group>
      {j.map((pt, i) => (
        <mesh key={`n${i}`} position={[pt[0], pt[1], 0.3]}>
          <circleGeometry args={[i === 0 ? 0.12 : 0.18, 32]} />
          <meshBasicMaterial color={i === 0 ? '#ffffff' : '#ff9d3d'} />
        </mesh>
      ))}
      {[0, 1, 2].map((i) => (
        <Link key={`l${i}`} a={j[i]} b={j[i + 1]} />
      ))}
    </group>
  );
};

export const TestLab25D: React.FC = () => {
  const {width, height} = useVideoConfig();
  return (
    <AbsoluteFill style={{background: '#05070d'}}>
      <ThreeCanvas width={width} height={height} style={{backgroundColor: '#05070d'}}>
        <CameraRig zoomIn={[20.6, 20.6, 15]} lookY={[0.5, 0.5, 0]} />
        <Sky />
        <Moon />
        <Mountains />
        <Pendulum />
        <Character />
      </ThreeCanvas>
    </AbsoluteFill>
  );
};