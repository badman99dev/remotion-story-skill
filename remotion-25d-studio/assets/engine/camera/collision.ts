import * as THREE from 'three';
import {ColliderBox} from './colliders';

/**
 * Camera collision math (Rule 6). Pure + deterministic:
 *  - a 0.8-unit clearance sphere around the camera is approximated by
 *    expanding each collider box;
 *  - if the camera is inside, clamp it out to the nearest box face;
 *  - also sample the look-ray and report any box it passes through.
 */

export interface CameraHit {
  name: string;
  kind: 'position' | 'look';
}

export interface GuardResult {
  position: THREE.Vector3;
  hits: CameraHit[];
}

export function guardCamera(
  position: THREE.Vector3,
  target: THREE.Vector3,
  boxes: ColliderBox[],
  clearance = 0.8,
  lookSamples = 12,
): GuardResult {
  const out = position.clone();
  const hits: CameraHit[] = [];

  for (const {name, box} of boxes) {
    const b = box.clone().expandByScalar(clearance);
    if (!b.containsPoint(out)) continue;

    hits.push({name, kind: 'position'});

    // push out along the axis of least penetration (nearest safe face)
    const c = b.getCenter(new THREE.Vector3());
    const dx = out.x - c.x;
    const dy = out.y - c.y;
    const dz = out.z - c.z;
    const px = b.max.x - c.x - Math.abs(dx);
    const py = b.max.y - c.y - Math.abs(dy);
    const pz = b.max.z - c.z - Math.abs(dz);
    if (px <= py && px <= pz) out.x = dx >= 0 ? b.max.x : b.min.x;
    else if (py <= pz) out.y = dy >= 0 ? b.max.y : b.min.y;
    else out.z = dz >= 0 ? b.max.z : b.min.z;
  }

  // look-ray sampling from the (clamped) camera position — only for boxes
  // flagged blocksLook (near walls), so big backdrops don't spam warnings
  const dir = target.clone().sub(out);
  for (const {name, box, blocksLook} of boxes) {
    if (!blocksLook) continue;
    for (let i = 1; i <= lookSamples; i++) {
      const sample = out.clone().addScaledVector(dir, i / (lookSamples + 1));
      if (box.containsPoint(sample)) {
        hits.push({name, kind: 'look'});
        break;
      }
    }
  }

  return {position: out, hits};
}

export function formatGuardWarning(frame: number, hit: CameraHit): string {
  return hit.kind === 'position'
    ? `[CameraGuard] frame ${frame}: camera clipped into "${hit.name}" → clamped to safe boundary`
    : `[CameraGuard] frame ${frame}: look-ray passes through "${hit.name}"`;
}

/**
 * Per-frame log of guard events. CameraRig clears it at the start of each frame
 * render and pushes messages; <GuardHud> (an HTML overlay) prints them on the
 * frame, so clipping is visible in the render itself, not just in console.
 */
export const guardLog: string[] = [];
