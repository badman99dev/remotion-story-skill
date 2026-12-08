import React from 'react';
import {useCurrentFrame} from 'remotion';
import {emitPhysicsWarning} from './index';

/**
 * DetachableProp — Dynamic Joint Delinking (World-Coordinate Handoff, Rule 4).
 *
 * A prop (chakra, arrow, sword, ball) is parented to a moving joint until
 * `releaseFrame`; at that exact frame it **delinks** and keeps flying in WORLD
 * space on its own `flightFn` trajectory, with zero frame jump at the seam.
 * Give a `reattachFrame` and it is caught / re-linked back onto the joint.
 *
 * Determinism (Rule 1): every frame is a pure function of `useCurrentFrame()`.
 * `attachTo(frame)` MUST be a pure function of that frame so the launch sample
 * (`attachTo(releaseFrame)`) is identical in every parallel render worker.
 *
 * `angle` is a single Z-rotation in **radians** (fed straight into three's
 * `rotation={[0, 0, angle]}`).
 */

export type Vec3Tuple = [number, number, number];

export interface AttachSample {
  pos: Vec3Tuple;
  angle: number;
}

/**
 * World transform of the joint the prop is glued to.
 * `frame` is optional: pass a frame and the closure returns that frame's
 * transform (required for a perfect handoff, because the launch sample is
 * taken at `releaseFrame`, not the current frame).
 */
export type AttachFn = (frame?: number) => AttachSample;

/** World trajectory after delink. `elapsedFrames` is 0 on the release frame. */
export type FlightFn = (
  elapsedFrames: number,
  launchPos: Vec3Tuple,
) => AttachSample;

export type DetachPhase = 'attached' | 'flying' | 'reattached';

export interface DetachableResolveOptions {
  frame: number;
  attachTo: AttachFn;
  releaseFrame: number;
  reattachFrame?: number;
  flightFn: FlightFn;
  /** Name used in warning messages. */
  label?: string;
  /** Set false to skip console.warn (warnings still returned). */
  log?: boolean;
}

export interface DetachableState {
  phase: DetachPhase;
  pos: Vec3Tuple;
  angle: number;
  /** The frozen joint sample at `releaseFrame` (the flight origin). */
  launch: AttachSample;
  /** Frames since release (0 while still attached). */
  elapsed: number;
  warnings: string[];
}

const sub = (a: Vec3Tuple, b: Vec3Tuple): Vec3Tuple => [
  a[0] - b[0],
  a[1] - b[1],
  a[2] - b[2],
];
const add = (a: Vec3Tuple, b: Vec3Tuple): Vec3Tuple => [
  a[0] + b[0],
  a[1] + b[1],
  a[2] + b[2],
];
const dist = (a: Vec3Tuple, b: Vec3Tuple): number =>
  Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
const fmt = (n: number): string => (Math.round(n * 1000) / 1000).toString();

/**
 * Pure resolver. Returns the prop's world transform for `frame` plus the phase.
 *
 * Handoff guarantee: the flight curve is shifted so `flightFn(0, launch)` lands
 * exactly on `launch` (position AND angle), so there is never a one-frame pop.
 */
export function resolveDetachableProp(
  opts: DetachableResolveOptions,
): DetachableState {
  const {
    frame,
    attachTo,
    releaseFrame,
    reattachFrame,
    flightFn,
    label = 'prop',
    log = true,
  } = opts;
  const warnings: string[] = [];

  const launch = attachTo(releaseFrame);
  const reattached = reattachFrame != null && frame >= reattachFrame;

  if (frame < releaseFrame) {
    const s = attachTo(frame);
    return {phase: 'attached', pos: s.pos, angle: s.angle, launch, elapsed: 0, warnings};
  }

  if (reattached) {
    const s = attachTo(frame);
    return {phase: 'reattached', pos: s.pos, angle: s.angle, launch, elapsed: 0, warnings};
  }

  const elapsed = frame - releaseFrame;
  const origin = flightFn(0, launch.pos);
  const posOffset = sub(launch.pos, origin.pos);
  const angleOffset = launch.angle - origin.angle;

  if (dist(origin.pos, launch.pos) > 0.02 || Math.abs(angleOffset) > 0.08) {
    const message =
      `⚠️ Detachable Prop Warning: flightFn(0) did not start on the launch ` +
      `transform (Δpos=${fmt(dist(origin.pos, launch.pos))}, ` +
      `Δang=${fmt(angleOffset)}) — auto-corrected for a seamless handoff [${label}]`;
    warnings.push(message);
    if (log) emitPhysicsWarning(`detach:${label}:${message}`, message);
  }

  const flown = flightFn(elapsed, launch.pos);
  return {
    phase: 'flying',
    pos: add(flown.pos, posOffset),
    angle: flown.angle + angleOffset,
    launch,
    elapsed,
    warnings,
  };
}

export interface DetachablePropProps {
  attachTo: AttachFn;
  releaseFrame: number;
  reattachFrame?: number;
  flightFn: FlightFn;
  children: React.ReactNode;
  /** Name used in warning messages. */
  label?: string;
  /** Draw a debug gizmo at the pivot (default false). */
  showDebugHud?: boolean;
}

export const DetachableProp: React.FC<DetachablePropProps> = ({
  attachTo,
  releaseFrame,
  reattachFrame,
  flightFn,
  children,
  label,
  showDebugHud = false,
}) => {
  const frame = useCurrentFrame();
  const state = resolveDetachableProp({
    frame,
    attachTo,
    releaseFrame,
    reattachFrame,
    flightFn,
    label,
  });

  return (
    <group position={state.pos} rotation={[0, 0, state.angle]}>
      {children}
      {showDebugHud && (
        <>
          <mesh renderOrder={60}>
            <circleGeometry args={[0.08, 20]} />
            <meshBasicMaterial
              color={state.phase === 'flying' ? '#ff5d5d' : '#5dff9b'}
              depthWrite={false}
              toneMapped={false}
            />
          </mesh>
          <mesh position={[0, 0, 0.01]} renderOrder={61}>
            <circleGeometry args={[0.03, 16]} />
            <meshBasicMaterial color="#04070d" depthWrite={false} toneMapped={false} />
          </mesh>
        </>
      )}
    </group>
  );
};

export default DetachableProp;
