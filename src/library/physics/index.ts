import Matter from 'matter-js';

/**
 * physics/ — deterministic IK + baked physics (Rule 4).
 *
 * Everything here is pure per-frame math or a one-time bake. NEVER step a live
 * engine during render (Remotion renders frames in parallel).
 *
 * Upgraded with a Blender-style parent-controlled rig:
 *  - `solveBoneChain`  : every parent declares a `childLock` for its child
 *                        (min/max range + free | rigidLock | worldStabilize).
 *  - `solveTwoBoneIK`  : reach guard — a target beyond the pins either
 *                        straight-locks (default) or stretches up to 1.15×.
 *  - `solveTwoBoneIKRig`: same guard, in the character-rig convention
 *                        (y-up, bone points -y, positive angle = forward/+x).
 *  - `bakePendulum`    : multi-joint Matter.js baker (frictionAir 0.0005).
 *
 * Every clamp / over-reach prints ONE `⚠️ … Warning` via console.warn and is
 * also returned in `warnings` so a HUD can show it in the render itself.
 */

export interface Vec2 {
  x: number;
  y: number;
}

export const DEG = Math.PI / 180;
export const degToRad = (deg: number): number => deg * DEG;
export const radToDeg = (rad: number): number => rad / DEG;
export const clamp = (v: number, min: number, max: number): number =>
  Math.min(max, Math.max(min, v));
export const clampDeg = (v: number, minDeg: number, maxDeg: number): number =>
  clamp(v, minDeg, maxDeg);

/* --------------------------- warning plumbing ----------------------------- */

const loggedWarnings = new Set<string>();

/** Log a warning once per unique message (parallel workers each have a copy). */
export const emitPhysicsWarning = (key: string, message: string): void => {
  if (loggedWarnings.has(key)) return;
  loggedWarnings.add(key);
  console.warn(message);
};

/** Test helper: allow the same warning to be printed again. */
export const resetPhysicsWarningLog = (): void => loggedWarnings.clear();

const fmt = (n: number): string => {
  const r = Math.round(n * 10) / 10;
  return Number.isInteger(r) ? `${r}` : r.toFixed(1);
};

/* --------------------- parent-controlled child locks ---------------------- */

export type ChildLockMode = 'free' | 'rigidLock' | 'worldStabilize';

/**
 * Declared by the PARENT joint for its child.
 *  - 'free'           : child may rotate inside [minDeg, maxDeg].
 *  - 'rigidLock'      : child local angle is forced to 0° (weapon hold).
 *  - 'worldStabilize' : child counter-rotates so its WORLD angle stays at
 *                       `worldTargetDeg` while the parent moves (flat foot).
 */
export interface ChildLock {
  minDeg?: number;
  maxDeg?: number;
  mode?: ChildLockMode;
  /** Only used by 'worldStabilize'. Default 0°. */
  worldTargetDeg?: number;
}

export interface JointNode {
  name: string;
  /** Name of the parent joint. Omit for the chain root. */
  parent?: string | null;
  /** Requested LOCAL angle (degrees), relative to the parent. */
  angleDeg: number;
  /** Lock this parent applies to its CHILD joint. */
  childLock?: ChildLock;
}

export interface SolvedJoint {
  name: string;
  parent: string | null;
  mode: ChildLockMode;
  requestedDeg: number;
  /** Final local angle actually applied to the rig. */
  localDeg: number;
  /** Accumulated angle in world space. */
  worldDeg: number;
  clamped: boolean;
}

export interface BoneChainResult {
  joints: SolvedJoint[];
  /** Same joints keyed by name for ergonomic lookups. */
  world: Record<string, SolvedJoint>;
  warnings: string[];
}

/**
 * Solve a hierarchical FK chain with Blender-style parent-controlled locks.
 * Nodes must be listed parent-first (root → tip).
 */
export function solveBoneChain(
  nodes: JointNode[],
  opts: {log?: boolean} = {},
): BoneChainResult {
  const {log = true} = opts;
  const nodeMap: Record<string, JointNode> = {};
  const world: Record<string, SolvedJoint> = {};
  const solved: SolvedJoint[] = [];
  const warnings: string[] = [];

  const warn = (key: string, message: string) => {
    warnings.push(message);
    if (log) emitPhysicsWarning(key, message);
  };

  for (const node of nodes) {
    const parentName = node.parent ?? null;
    const parentNode = parentName ? nodeMap[parentName] : undefined;
    const parentSolved = parentName ? world[parentName] : undefined;
    const parentWorld = parentSolved ? parentSolved.worldDeg : 0;

    const lock = parentNode?.childLock;
    const mode: ChildLockMode = lock?.mode ?? 'free';
    const minDeg = lock?.minDeg ?? -180;
    const maxDeg = lock?.maxDeg ?? 180;
    const requestedDeg = node.angleDeg;

    let localDeg = requestedDeg;
    let clamped = false;

    if (mode === 'rigidLock') {
      localDeg = 0;
      if (Math.abs(requestedDeg) > 1e-6) {
        clamped = true;
        warn(
          `lock:${parentName}>${node.name}:rigid:${fmt(requestedDeg)}`,
          `⚠️ Child Rotation Lock Warning: [${parentName}] locked [${node.name}] rigidly at 0° (requested ${fmt(requestedDeg)}°)`,
        );
      }
    } else if (mode === 'worldStabilize') {
      const worldTargetDeg = lock?.worldTargetDeg ?? 0;
      const desired = worldTargetDeg - parentWorld;
      localDeg = clampDeg(desired, minDeg, maxDeg);
      if (Math.abs(localDeg - desired) > 1e-6) {
        clamped = true;
        warn(
          `lock:${parentName}>${node.name}:world:${fmt(desired)}:${minDeg}:${maxDeg}`,
          `⚠️ Child Rotation Lock Warning: [${parentName}] stabilised [${node.name}] to world ${fmt(worldTargetDeg)}° but local limit [${fmt(minDeg)}°, ${fmt(maxDeg)}°] forced ${fmt(localDeg)}°`,
        );
      }
    } else {
      localDeg = clampDeg(requestedDeg, minDeg, maxDeg);
      if (Math.abs(localDeg - requestedDeg) > 1e-6) {
        clamped = true;
        warn(
          `lock:${parentName}>${node.name}:free:${fmt(requestedDeg)}:${minDeg}:${maxDeg}`,
          `⚠️ Child Rotation Lock Warning: [${parentName}] locked [${node.name}] to [${fmt(minDeg)}°, ${fmt(maxDeg)}°] (requested ${fmt(requestedDeg)}°)`,
        );
      }
    }

    const result: SolvedJoint = {
      name: node.name,
      parent: parentName,
      mode,
      requestedDeg,
      localDeg,
      worldDeg: parentWorld + localDeg,
      clamped,
    };
    solved.push(result);
    world[node.name] = result;
    nodeMap[node.name] = node;
  }

  return {joints: solved, world, warnings};
}

/* ----------------------- reach & stretch guard (IK) ----------------------- */

export interface ReachGuard {
  /** Distance actually used for the solve (after clamping). */
  distance: number;
  /** Bone length sum including any stretch. */
  reach: number;
  /** 1 = no stretch, >1 = stretched (max `maxStretch`). */
  stretch: number;
  clamped: boolean;
  warning: string | null;
}

export interface IKOptions {
  /** 1 = elbow clockwise, -1 = counter-clockwise. Default 1. */
  bend?: 1 | -1;
  /** Default false: over-reach straight-locks the limb. */
  allowStretch?: boolean;
  /** Hard ceiling for stretching. Default 1.15×. */
  maxStretch?: number;
  /** Name used in warning messages. */
  label?: string;
  /** Set false to skip console.warn (warnings still returned). */
  log?: boolean;
}

function applyReachGuard(
  root: Vec2,
  target: Vec2,
  len1: number,
  len2: number,
  opts: IKOptions,
): ReachGuard {
  const allowStretch = opts.allowStretch ?? false;
  const maxStretch = opts.maxStretch ?? 1.15;
  const label = opts.label ?? 'limb';
  const rawDist = Math.hypot(target.x - root.x, target.y - root.y);
  const baseReach = len1 + len2;
  const minReach = Math.abs(len1 - len2);

  let stretch = 1;
  let clamped = false;
  let warning: string | null = null;
  let distance = rawDist;

  if (rawDist > baseReach + 1e-6) {
    if (allowStretch) {
      const ratio = rawDist / baseReach;
      stretch = Math.min(ratio, maxStretch);
      clamped = ratio > maxStretch + 1e-6;
      distance = Math.min(rawDist, baseReach * stretch);
      warning =
        `⚠️ Bone Reach Warning: Target exceeds pin distance (d=${fmt(rawDist)}, reach=${fmt(baseReach)}) — ` +
        `stretched ${stretch.toFixed(2)}× (max ${maxStretch.toFixed(2)}×) [${label}]`;
    } else {
      clamped = true;
      distance = baseReach;
      warning =
        `⚠️ Bone Reach Warning: Target exceeds pin distance (d=${fmt(rawDist)}, reach=${fmt(baseReach)}) — ` +
        `limb straight-locked, pin kept attached [${label}]`;
    }
  } else if (rawDist < minReach - 1e-6) {
    clamped = true;
    distance = minReach;
    warning =
      `⚠️ Bone Reach Warning: Target inside min pin distance (d=${fmt(rawDist)}, min=${fmt(minReach)}) — ` +
      `over-bent lock [${label}]`;
  }

  if (warning) emitOnce(opts.log ?? true, `reach:${label}:${warning}`, warning);

  return {distance, reach: baseReach * stretch, stretch, clamped, warning};
}

function emitOnce(log: boolean, key: string, message: string): void {
  if (log) emitPhysicsWarning(key, message);
}

/* ------------------------------- Two-bone IK ------------------------------ */

export interface TwoBoneSolution {
  /** Upper-bone world angle (radians), measured from +x axis. */
  rootAngle: number;
  /** Lower-bone local angle relative to the upper bone (radians). */
  jointAngle: number;
  /** True when the target was clamped (distance or stretch ceiling). */
  clamped: boolean;
  /** 1 = no stretch, >1 = stretched (max `maxStretch`). */
  stretch: number;
  /** Distance actually solved (after clamping). */
  distance: number;
  /** Human-readable guard messages for this solve. */
  warnings: string[];
}

/**
 * Solve upper+lower bone angles so the tip reaches `target` (matter space).
 * Hand/foot target locking (e.g. grabbing a prop, planting a foot).
 */
export function solveTwoBoneIK(
  root: Vec2,
  target: Vec2,
  len1: number,
  len2: number,
  bend: 1 | -1 = 1,
  opts: IKOptions = {},
): TwoBoneSolution {
  const guard = applyReachGuard(root, target, len1, len2, opts);
  const warnings = guard.warning ? [guard.warning] : [];

  const l1 = len1 * guard.stretch;
  const l2 = len2 * guard.stretch;
  const dist = Math.max(guard.distance, 1e-3);
  const base = Math.atan2(target.y - root.y, target.x - root.x);

  const cosA = (l1 * l1 + dist * dist - l2 * l2) / (2 * l1 * dist);
  const a = Math.acos(clamp(cosA, -1, 1));
  const cosB = (l1 * l1 + l2 * l2 - dist * dist) / (2 * l1 * l2);
  const b = Math.acos(clamp(cosB, -1, 1));

  return {
    rootAngle: base + bend * a,
    jointAngle: bend * (Math.PI - b),
    clamped: guard.clamped,
    stretch: guard.stretch,
    distance: guard.distance,
    warnings,
  };
}

export interface RigIKSolution {
  /** Shoulder/hip world angle (radians) in rig space. */
  shoulderAngle: number;
  /** Elbow/knee local flexion (radians), always ≥ 0 (natural bend). */
  elbowAngle: number;
  clamped: boolean;
  stretch: number;
  distance: number;
  warnings: string[];
}

/**
 * Two-bone IK in the character-rig convention:
 *  - bones point along -y at 0 rad and rotate toward +x for positive angles;
 *  - `target` is relative to the root (shoulder/hip) in rig space (y up);
 *  - the elbow flexes forward (positive local angle).
 *
 * Same reach guard as `solveTwoBoneIK`: over-reach straight-locks unless
 * `allowStretch` (max 1.15×) and always warns.
 */
export function solveTwoBoneIKRig(
  target: Vec2,
  len1: number,
  len2: number,
  opts: IKOptions = {},
): RigIKSolution {
  const guard = applyReachGuard({x: 0, y: 0}, target, len1, len2, opts);
  const warnings = guard.warning ? [guard.warning] : [];

  const l1 = len1 * guard.stretch;
  const l2 = len2 * guard.stretch;
  const dist = Math.max(guard.distance, 1e-3);
  const heading = Math.atan2(target.x, -target.y);

  const cosA = (l1 * l1 + dist * dist - l2 * l2) / (2 * l1 * dist);
  const alpha = Math.acos(clamp(cosA, -1, 1));
  const cosB = (l1 * l1 + l2 * l2 - dist * dist) / (2 * l1 * l2);
  const beta = Math.acos(clamp(cosB, -1, 1));

  return {
    shoulderAngle: heading - alpha,
    elbowAngle: Math.PI - beta,
    clamped: guard.clamped,
    stretch: guard.stretch,
    distance: guard.distance,
    warnings,
  };
}

/* --------------------------- forward kinematics --------------------------- */

/** FK tip of a 2-bone chain (matter space) — used by tests / stretch proof. */
export function fk2BoneMatter(
  root: Vec2,
  rootAngle: number,
  jointAngle: number,
  len1: number,
  len2: number,
): {joint: Vec2; tip: Vec2} {
  const joint = {
    x: root.x + Math.cos(rootAngle) * len1,
    y: root.y + Math.sin(rootAngle) * len1,
  };
  const tip = {
    x: joint.x + Math.cos(rootAngle + jointAngle) * len2,
    y: joint.y + Math.sin(rootAngle + jointAngle) * len2,
  };
  return {joint, tip};
}

/** FK tip of a 2-bone chain in the character-rig convention (y up). */
export function fk2BoneRig(
  root: Vec2,
  shoulderAngle: number,
  elbowAngle: number,
  len1: number,
  len2: number,
): {joint: Vec2; tip: Vec2} {
  const joint = {
    x: root.x + Math.sin(shoulderAngle) * len1,
    y: root.y - Math.cos(shoulderAngle) * len1,
  };
  const world = shoulderAngle + elbowAngle;
  const tip = {
    x: joint.x + Math.sin(world) * len2,
    y: joint.y - Math.cos(world) * len2,
  };
  return {joint, tip};
}

/* --------------------------------- FABRIK --------------------------------- */

/** Multi-joint chain solve (ropes, tails, >2-bone limbs). */
export function fabrik(
  joints: Vec2[],
  target: Vec2,
  lengths: number[],
  iterations = 10,
): Vec2[] {
  const p = joints.map((j) => ({...j}));
  if (p.length < 2) return p;
  const total = lengths.reduce((a, b) => a + b, 0);

  if (Math.hypot(target.x - p[0].x, target.y - p[0].y) > total) {
    for (let i = 1; i < p.length; i++) {
      const d = Math.hypot(target.x - p[i - 1].x, target.y - p[i - 1].y) || 1e-6;
      const t = lengths[i - 1] / d;
      p[i].x = p[i - 1].x + (target.x - p[i - 1].x) * t;
      p[i].y = p[i - 1].y + (target.y - p[i - 1].y) * t;
    }
    return p;
  }

  for (let it = 0; it < iterations; it++) {
    p[p.length - 1] = {...target};
    for (let i = p.length - 2; i >= 0; i--) {
      const d = Math.hypot(p[i].x - p[i + 1].x, p[i].y - p[i + 1].y) || 1e-6;
      const t = lengths[i] / d;
      p[i].x = p[i + 1].x + (p[i].x - p[i + 1].x) * t;
      p[i].y = p[i + 1].y + (p[i].y - p[i + 1].y) * t;
    }
    p[0] = {...joints[0]};
    for (let i = 1; i < p.length; i++) {
      const d = Math.hypot(p[i].x - p[i - 1].x, p[i].y - p[i - 1].y) || 1e-6;
      const t = lengths[i - 1] / d;
      p[i].x = p[i - 1].x + (p[i].x - p[i - 1].x) * t;
      p[i].y = p[i - 1].y + (p[i].y - p[i - 1].y) * t;
    }
  }
  return p;
}

/* ------------------------------ Baked pendulum ---------------------------- */

export interface PendulumOptions {
  frames: number;
  fps: number;
  /** Link length in world units. */
  seg?: number;
  /** Number of links. */
  links?: number;
  /** Release angle (degrees) from the vertical. */
  startAngleDeg?: number;
  frictionAir?: number;
  damping?: number;
  gravity?: number;
}

export interface PendulumBake {
  /** traj[frame] = [x0, y0, x1, y1, ...] per link, in matter space (y = down). */
  traj: number[][];
  seg: number;
  links: number;
}

/**
 * Bake a multi-joint pinned pendulum/chain with matter-js. Runs ONCE at module
 * load; the scene then samples `traj[frame]` (pure lookup, deterministic).
 *
 * Defaults: frictionAir 0.0005 (long, lively swing), constraint damping 0 and
 * `gravity 0.1`. Matter's gravity is in pixel/step² units: at `1` a 1.25-unit
 * chain swings faster than the sample rate and the solver eats the energy
 * (it dies in ~1 s). `0.1` gives a readable multi-second swing at 30 fps.
 *
 * The frame is always integrated with fixed sub-steps of ≤ 16.67 ms (Matter's
 * recommended delta), so `fps` never changes the simulated path.
 */
export function bakePendulum(opts: PendulumOptions): PendulumBake {
  const {
    frames,
    fps,
    seg = 1.25,
    links = 3,
    startAngleDeg = 40,
    frictionAir = 0.0005,
    damping = 0,
    gravity = 0.1,
  } = opts;

  const engine = Matter.Engine.create();
  engine.gravity.y = gravity;

  const th = (startAngleDeg * Math.PI) / 180;
  const bodies = Array.from({length: links}, (_, i) => {
    const d = (i + 1) * seg;
    return Matter.Bodies.circle(Math.sin(th) * d, Math.cos(th) * d, 0.16, {
      frictionAir,
      density: 0.004,
    });
  });
  Matter.Composite.add(engine.world, bodies);

  const constraints = [
    Matter.Constraint.create({
      pointA: {x: 0, y: 0},
      bodyB: bodies[0],
      length: seg,
      stiffness: 1,
      damping,
    }),
  ];
  for (let i = 1; i < links; i++) {
    constraints.push(
      Matter.Constraint.create({
        bodyA: bodies[i - 1],
        bodyB: bodies[i],
        length: seg,
        stiffness: 1,
        damping,
      }),
    );
  }
  Matter.Composite.add(engine.world, constraints);

  const traj: number[][] = [];
  const frameDelta = 1000 / fps;
  const substeps = Math.max(1, Math.ceil(frameDelta / 16.667 - 1e-6));
  const stepDelta = frameDelta / substeps;
  for (let f = 0; f < frames; f++) {
    for (let s = 0; s < substeps; s++) {
      Matter.Engine.update(engine, stepDelta); // fixed timestep sub-steps
    }
    traj.push(bodies.flatMap((b) => [b.position.x, b.position.y]));
  }
  return {traj, seg, links};
}

/** Deterministic frame lookup with clamping. */
export function samplePendulum(bake: PendulumBake, frame: number): number[] {
  const i = Math.min(Math.max(Math.round(frame), 0), bake.traj.length - 1);
  return bake.traj[i];
}

export {
  DetachableProp,
  resolveDetachableProp,
} from './DetachableProp';
export type {
  Vec3Tuple,
  AttachSample,
  AttachFn,
  FlightFn,
  DetachPhase,
  DetachableState,
  DetachableResolveOptions,
  DetachablePropProps,
} from './DetachableProp';

export default {
  solveBoneChain,
  solveTwoBoneIK,
  solveTwoBoneIKRig,
  fk2BoneMatter,
  fk2BoneRig,
  fabrik,
  bakePendulum,
  samplePendulum,
  clampDeg,
  degToRad,
  radToDeg,
};