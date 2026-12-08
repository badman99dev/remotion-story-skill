/**
 * rig/space.ts — coordinate helpers for characters (pure math, no art).
 *
 * Three spaces are involved when something is held:
 *   WORLD      the scene's 3D coordinates (what props/cameras use)
 *   CHARACTER  2D, origin at the pelvis, x = "forward" (mirrored by `facing`), y up,
 *              measured in the character's own units (before `scale`)
 *   JOINT      relative to a parent joint (what `rotation` on a <group> uses)
 *
 * IK targets live in CHARACTER space; props live in WORLD space. These helpers
 * convert between them so a hand can be bound to a prop's world point and a prop
 * can be glued to a hand's world point — with the SAME numbers the renderer uses.
 */
export type V2 = [number, number];
export type V3 = [number, number, number];

export interface Placement {
  /** World position of the character's feet-centre (where it stands). */
  position: V3;
  /** +1 faces +x, −1 mirrored. */
  facing: 1 | -1;
  scale?: number;
  /** Height of the pelvis above the feet, in character units (the y=0 of CHARACTER space). */
  pelvisHeight: number;
}

/** CHARACTER space point (+ optional z offset in front of the character plane) → WORLD. */
export function charToWorld(p: Placement, [x, y]: V2, zOffset = 0): V3 {
  const s = p.scale ?? 1;
  return [p.position[0] + p.facing * s * x, p.position[1] + s * (p.pelvisHeight + y), p.position[2] + s * zOffset];
}

/** WORLD point → CHARACTER space (use for IK targets). Inverse of charToWorld (x,y). */
export function worldToChar(p: Placement, world: V3): V2 {
  const s = p.scale ?? 1;
  return [((world[0] - p.position[0]) / s) * p.facing, (world[1] - p.position[1]) / s - p.pelvisHeight];
}

/**
 * Forward kinematics of a bone chain in the rig convention (bone points −y at 0 rad,
 * positive angle rotates toward +x; angles are RELATIVE to the parent bone).
 * Returns the end point of every bone, so the last entry is e.g. wrist or grip.
 * Use the SAME angles your renderer feeds to the <group rotation>s — never a copy.
 */
export function fkChain(start: V2, relAnglesRad: number[], lengths: number[]): V2[] {
  let [x, y] = start;
  let a = 0;
  const out: V2[] = [];
  for (let i = 0; i < lengths.length; i++) {
    a += relAnglesRad[i] ?? 0;
    x += Math.sin(a) * lengths[i];
    y += -Math.cos(a) * lengths[i];
    out.push([x, y]);
  }
  return out;
}
