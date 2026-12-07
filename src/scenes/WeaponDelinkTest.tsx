import React from 'react';
import {ThreeCanvas} from '@remotion/three';
import {AbsoluteFill, Sequence, useCurrentFrame, useVideoConfig} from 'remotion';
import * as THREE from 'three';
import {
  BaseHero,
  BowRig,
  CameraRig,
  ContactShadow,
  DetachableProp,
  StageLight,
  heroHandWorld,
  solveBowRig,
  worldToHeroPelvis,
} from '../library';

/**
 * WeaponDelinkTest — proves the two new Rule-4 mechanisms over 5 s (150 f):
 *
 *  A) Hero A fires the <BowRig>: V-shaped 3-pin string stretch while drawing,
 *     then a DOUBLE DELINK at frame 60 — the arrow delinks off the nockPin and
 *     flies to the target, while Hero A's right (draw) hand recoils off the
 *     string (two-bone IK reach guard) and the nockPin rings with a damped
 *     sine twang `sin(t·45)·exp(−t·8)`.
 *  B) Hero B winds up and throws a spinning <Chakra> — attached to the hand
 *     via <DetachableProp> (world-coordinate handoff), then it delinks at
 *     frame 45 and spins away toward the far side.
 */

/* ---- stage ---- */
const FLOOR_Y = -2.2;
const WALL_Z = -3.2;
const HERO_A: [number, number, number] = [-1.3, 0, 0.22];
const HERO_B: [number, number, number] = [2.0, 0, 0.22];

/* ---- bow (Hero A) ---- */
const BOW_POS: [number, number, number] = [-0.9, 0.7, 0.36];
const BOW_LEN = 1.5;
const MAX_DRAW = 0.5;
const DRAW_START = 20;
const BOW_RELEASE = 60;
const ARROW_TARGET: [number, number, number] = [6.0, 3.0, 0.36];

/* ---- chakra (Hero B) ---- */
const CHAKRA_RELEASE = 45;
const CHAKRA_TARGET: [number, number, number] = [-6.0, 2.2, 0.36];

const ease = (t: number): number => {
  const u = Math.min(1, Math.max(0, t));
  return u * u * (3 - 2 * u);
};

/* ------------------------------- chakra art ------------------------------- */
const ChakraMesh: React.FC = () => {
  const ring = React.useMemo(() => new THREE.TorusGeometry(0.32, 0.045, 10, 28), []);
  return (
    <group>
      <mesh geometry={ring}>
        <meshBasicMaterial color="#dfe8f2" toneMapped={false} />
      </mesh>
      {Array.from({length: 8}, (_, i) => {
        const a = (i / 8) * Math.PI * 2;
        return (
          <mesh key={i} position={[Math.cos(a) * 0.19, Math.sin(a) * 0.19, 0.01]} rotation={[0, 0, a]}>
            <circleGeometry args={[0.13, 3]} />
            <meshBasicMaterial color="#9fb2c6" toneMapped={false} />
          </mesh>
        );
      })}
      <mesh position={[0, 0, 0.02]}>
        <circleGeometry args={[0.1, 20]} />
        <meshBasicMaterial color="#ffcf4d" toneMapped={false} />
      </mesh>
      <mesh position={[0, 0, 0.03]}>
        <circleGeometry args={[0.045, 16]} />
        <meshBasicMaterial color="#2a3a4d" toneMapped={false} />
      </mesh>
    </group>
  );
};

/* ===================== Part 1 — WorldStage (NO camera) ===================== */
const WorldStage: React.FC<{showDebugHud: boolean}> = ({showDebugHud}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();

  const bowSolve = (f: number = frame) =>
    solveBowRig({
      frame: f,
      fps,
      position: BOW_POS,
      facing: 1,
      length: BOW_LEN,
      drawStartFrame: DRAW_START,
      releaseFrame: BOW_RELEASE,
      maxDraw: MAX_DRAW,
    });

  const bow = bowSolve(frame);
  const heroAIk = worldToHeroPelvis(bow.handWorld, HERO_A, 1);
  // LEFT hand holds the grip handle, RIGHT hand draws the nock pin
  const heroAIkL = worldToHeroPelvis(bow.gripWorld, HERO_A, 1);

  const heroBIk = (f: number = frame): [number, number] => {
    const t = ease((f - CHAKRA_RELEASE) / 55);
    const windUp: [number, number] = [0.82, 2.3];
    const follow: [number, number] = [1.05, 1.65];
    return [
      windUp[0] + (follow[0] - windUp[0]) * t,
      windUp[1] + (follow[1] - windUp[1]) * t,
    ];
  };

  const chakraFlight = (elapsed: number, launch: [number, number, number]) => {
    const dx = CHAKRA_TARGET[0] - launch[0];
    const dy = CHAKRA_TARGET[1] - launch[1];
    const dz = CHAKRA_TARGET[2] - launch[2];
    const full = Math.hypot(dx, dy, dz) || 1e-6;
    const travelled = Math.min(0.22 * elapsed, full);
    const nx = dx / full;
    const ny = dy / full;
    const nz = dz / full;
    return {
      pos: [
        launch[0] + nx * travelled,
        launch[1] + ny * travelled,
        launch[2] + nz * travelled,
      ] as [number, number, number],
      angle: elapsed * 0.95,
    };
  };

  return (
    <>
      <StageLight aim={[0, FLOOR_Y + 0.6, WALL_Z + 1]} yawDeg={6} elevationDeg={16} z={12} />

      <mesh position={[0, 0, WALL_Z]} receiveShadow>
        <planeGeometry args={[50, 26]} />
        <meshStandardMaterial color="#1b2233" roughness={1} metalness={0} />
      </mesh>
      <mesh position={[0, FLOOR_Y, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[50, 26]} />
        <meshStandardMaterial color="#2c3547" roughness={1} metalness={0} />
      </mesh>

      {/* ---- Hero A — archer + bow ---- */}
      <Sequence from={0} layout="none">
        <BaseHero
          position={HERO_A}
          action="idle"
          expression="neutral"
          ikTarget={heroAIk}
          ikAllowStretch
          ikTargetL={heroAIkL}
          ikAllowStretchL
          castShadow
        />
      </Sequence>
      <BowRig
        position={BOW_POS}
        facing={1}
        length={BOW_LEN}
        drawStartFrame={DRAW_START}
        releaseFrame={BOW_RELEASE}
        maxDraw={MAX_DRAW}
        target={ARROW_TARGET}
        arrowSpeed={0.28}
        arrowLength={0.85}
        showDebugHud={showDebugHud}
      />
      <ContactShadow x={HERO_A[0]} y={FLOOR_Y} z={HERO_A[2] + 0.05} radius={0.62} bounce={0.12} />

      {/* ---- Hero B — chakra thrower ---- */}
      <Sequence from={0} layout="none">
        <BaseHero
          position={HERO_B}
          action="idle"
          expression="happy"
          facing={-1}
          ikTarget={heroBIk()}
          ikAllowStretch
          castShadow
        />
      </Sequence>
      <DetachableProp
        label="chakra"
        attachTo={(f) => ({
          pos: heroHandWorld(f ?? frame, HERO_B, -1, {
            action: 'idle',
            ikTarget: heroBIk(f ?? frame),
            point: 'grip',
          }),
          angle: 0,
        })}
        releaseFrame={CHAKRA_RELEASE}
        flightFn={chakraFlight}
        showDebugHud={showDebugHud}
      >
        <ChakraMesh />
      </DetachableProp>
      <ContactShadow x={HERO_B[0]} y={FLOOR_Y} z={HERO_B[2] + 0.05} radius={0.62} bounce={0.12} />
    </>
  );
};

/* ================== Part 2 — CameraDirector (record pass) ================= */
const CameraDirector: React.FC = () => (
  <CameraRig
    mode="2.5d"
    preset="pan"
    zoom={[13, 12.4, 11.6]}
    lookY={[0.1, 0.15, 0.2]}
    panX={[0.0, 0.15, -0.15]}
    enableCollisionGuard={false}
  />
);

/* ------------------------------- on-screen log ---------------------------- */
const DelinkHud: React.FC = () => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const bow = solveBowRig({
    frame,
    fps,
    position: BOW_POS,
    facing: 1,
    length: BOW_LEN,
    drawStartFrame: DRAW_START,
    releaseFrame: BOW_RELEASE,
    maxDraw: MAX_DRAW,
  });
  const lines = [
    '[bow] 3 pins · topTip + bottomTip fixed · nockPin movable',
    `[draw] ${(bow.draw * 100).toFixed(0)}%  ·  ${bow.released ? 'RELEASED' : 'drawing'}`,
    `[twang] sin(t·45)·exp(−t·8) = ${bow.twang.toFixed(3)}`,
    `[hand] recoil ${(bow.recoil * 100).toFixed(0)}%  ·  whole-string V-stretch`,
    `[chakra] ${frame >= CHAKRA_RELEASE ? 'delinked → spinning flight' : 'held in hand'}`,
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
        background: 'rgba(6,10,20,0.72)',
        color: '#9be7ff',
        fontFamily: 'monospace',
        fontSize: 19,
        lineHeight: 1.4,
        whiteSpace: 'pre-wrap',
      }}
    >
      {lines.map((line) => (
        <div key={line}>{line}</div>
      ))}
    </div>
  );
};

export interface WeaponDelinkTestProps {
  /** Debug overlay (string/pins + phases). Default false. */
  showDebugHud?: boolean;
}

export const WeaponDelinkTest: React.FC<WeaponDelinkTestProps> = ({showDebugHud = false}) => {
  const {width, height} = useVideoConfig();
  return (
    <AbsoluteFill style={{background: '#1b2233'}}>
      <ThreeCanvas width={width} height={height} shadows="soft" style={{backgroundColor: '#1b2233'}}>
        <WorldStage showDebugHud={showDebugHud} />
        <CameraDirector />
      </ThreeCanvas>
      {showDebugHud && <DelinkHud />}
    </AbsoluteFill>
  );
};
