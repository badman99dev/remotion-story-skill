import Matter from 'matter-js';

/**
 * physics/ — deterministic IK + baked physics (Rule 4).
 * All functions are pure per-frame math or one-time bakes. NEVER step a live
 * engine during render (Remotion renders frames in parallel).
 */

export interface Vec2 {
  x: number;
  y: number;
}

/* ------------------------------- Two-bone IK ------------------------------ */

export interface TwoBoneSolution {
  /** Upper-bone world angle (radians), measured from +x axis. */
  rootAngle: number;
  /** Lower-bone local angle relative to the upper bone (radians). */
  jointAngle: number;
  /** True when the target is farther than the limb can reach (clamped). */
  clamped: boolean;
}

/**
 * Solve upper+lower bone angles so the tip reaches `target`.
 * Hand/foot target locking (e.g. grabbing a prop, planting a foot).
 *
 * @param bend 1 = clockwise elbow, -1 = counter-clockwise
 */
export function solveTwoBoneIK(
  root: Vec2,
  target: Vec2,
  len1: number,
  len2: number,
  bend: 1 | -1 = 1,
): TwoBoneSolution {
  const dx = target.x - root.x;
  const dy = target.y - root.y;
  let dist = Math.hypot(dx, dy);

  const maxReach = len1 + len2 - 1e-3;
  const minReach = Math.abs(len1 - len2) + 1e-3;
  let clamped = false;
  if (dist > maxReach) {
    dist = maxReach;
    clamped = true;
  }
  if (dist < minReach) {
    dist = minReach;
    clamped = true;
  }

  const base = Math.atan2(dy, dx);
  const cosA = (len1 * len1 + dist * dist - len2 * len2) / (2 * len1 * dist);
  const a = Math.acos(Math.min(1, Math.max(-1, cosA)));
  const cosB = (len1 * len1 + len2 * len2 - dist * dist) / (2 * len1 * len2);
  const b = Math.acos(Math.min(1, Math.max(-1, cosB)));

  return {
    rootAngle: base + bend * a,
    jointAngle: bend * (Math.PI - b),
    clamped,
  };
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
 * Bake a pinned pendulum/chain with matter-js. Runs ONCE at module load; the
 * scene then samples `traj[frame]` (pure lookup, deterministic).
 * Defaults: frictionAir 0.0005 (long, lively swing) + damping 0.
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
    gravity = 1,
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
    Matter.Constraint.create({pointA: {x: 0, y: 0}, bodyB: bodies[0], length: seg, stiffness: 1, damping}),
  ];
  for (let i = 1; i < links; i++) {
    constraints.push(
      Matter.Constraint.create({bodyA: bodies[i - 1], bodyB: bodies[i], length: seg, stiffness: 1, damping}),
    );
  }
  Matter.Composite.add(engine.world, constraints);

  const traj: number[][] = [];
  for (let f = 0; f < frames; f++) {
    Matter.Engine.update(engine, 1000 / fps);
    traj.push(bodies.flatMap((b) => [b.position.x, b.position.y]));
  }
  return {traj, seg, links};
}

/** Deterministic frame lookup with clamping. */
export function samplePendulum(bake: PendulumBake, frame: number): number[] {
  const i = Math.min(Math.max(Math.round(frame), 0), bake.traj.length - 1);
  return bake.traj[i];
}

export default {solveTwoBoneIK, fabrik, bakePendulum, samplePendulum};
