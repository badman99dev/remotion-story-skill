import React from 'react';
import {useThree} from '@react-three/fiber';
import {Easing, interpolate, useCurrentFrame, useVideoConfig} from 'remotion';
import * as THREE from 'three';
import {ColliderBox, colliderRegistry} from './colliders';
import {formatGuardWarning, guardCamera} from './collision';

/**
 * CameraRig — Rule 6 (stage-first, camera-last / recording pass).
 *
 *  - smooth curves only: Easing.bezier(0.25, 0.1, 0.25, 1)
 *  - mode '2.5d': yaw/pitch locked to 0 (flat planes stay flat); X/Y/Z only
 *  - mode '3d'  : full orbit + rotation
 *  - enableCollisionGuard: clamps the camera out of environment Box3s and warns
 *
 * The camera math lives in the pure `resolveCamera()` so tools like <GuardHud>
 * (an HTML overlay outside the canvas) can compute the exact same transform.
 */

export type CameraMode = '2.5d' | '3d';

export type CameraPreset =
  | 'dramaticZoom'
  | 'pan'
  | 'crane'
  | 'dollyZoom'
  | 'orbit3D'
  | 'handheldFloat'
  | 'impactShake';

export interface CameraRigProps {
  mode?: CameraMode;
  preset?: CameraPreset;
  /** [from, mid, to] camera Z keyframes (dolly). */
  zoom?: [number, number, number];
  /** [from, mid, to] crane / tilt-shift. */
  lookY?: [number, number, number];
  /** [from, mid, to] lateral slide. */
  panX?: [number, number, number];
  /** [yawStart, yawEnd] (3d only). */
  orbit?: [number, number];
  orbitTarget?: [number, number, number];
  /** 3d only: camera elevation above the horizon in degrees (e.g. 45 = look down). */
  elevationDeg?: number;
  /**
   * Where the [from, mid, to] keyframes sit, as fractions of the shot length.
   * Default [0, 0.3, 1] = hold ~30% then move. e.g. [0, 0.6, 1] = longer hold,
   * [0, 0.1, 1] = move almost immediately.
   */
  keyframeRatios?: [number, number, number];
  enableCollisionGuard?: boolean;
  /** Safety clearance sphere radius (default 0.8). */
  clearance?: number;
  /** Explicit colliders; omit to use the scene-wide collider registry. */
  colliders?: ColliderBox[];
}

const EASE = Easing.bezier(0.25, 0.1, 0.25, 1);
const CLAMP = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;

export interface ResolvedCamera {
  position: THREE.Vector3;
  lookPoint: THREE.Vector3;
  fov: number;
  mode: CameraMode;
}

/** Pure, frame-driven camera transform (no three.js instance needed). */
export function resolveCamera(
  frame: number,
  durationInFrames: number,
  props: CameraRigProps = {},
): ResolvedCamera {
  const {
    mode = '2.5d',
    preset = 'dramaticZoom',
    zoom = [17, 17, 13.5],
    lookY = [-2.5, -2.5, -2.2],
    panX = [0, 0, 0],
    orbit = [0, Math.PI * 0.5],
    orbitTarget = [0, 0, 0],
    elevationDeg,
    keyframeRatios = [0, 0.3, 1],
  } = props;

  const [r0, r1, r2] = keyframeRatios;
  // strictly increasing keys (Remotion's interpolate requires it), even for very short shots
  const k0 = Math.max(0, Math.round(durationInFrames * r0));
  const k1 = Math.max(k0 + 1, Math.round(durationInFrames * r1));
  const k2 = Math.max(k1 + 1, r2 >= 1 ? durationInFrames - 1 : Math.round(durationInFrames * r2));
  const keys: [number, number, number] = [k0, k1, k2];
  const e = {...CLAMP, easing: EASE};

  const zBase = interpolate(frame, keys, zoom, e);
  const ly = interpolate(frame, keys, lookY, e);
  const px = interpolate(frame, keys, panX, e);

  let x = px;
  let y = ly * 0.35;
  let z = zBase;
  let fov = 50;
  let yaw = 0;
  let pitch = 0;
  const lookTarget = new THREE.Vector3(px, ly, 0);

  if (preset === 'handheldFloat') {
    x += Math.sin(frame * 0.05) * 0.25;
    y += Math.sin(frame * 0.083) * 0.18;
  }
  if (preset === 'impactShake') {
    x += Math.sin(frame * 2.3) * 0.22;
    y += Math.cos(frame * 3.1) * 0.16;
  }
  if (preset === 'dollyZoom') {
    fov = interpolate(frame, keys, [50, 50, 68], e);
  }

  if (mode === '3d' && (preset === 'orbit3D' || orbit[0] !== orbit[1] || elevationDeg !== undefined)) {
    const a = interpolate(frame, keys, [orbit[0], orbit[0], orbit[1]], e);
    const elev = ((elevationDeg ?? 12) * Math.PI) / 180;
    yaw = a;
    pitch = -elev;
    const r = zBase;
    const t = new THREE.Vector3(orbitTarget[0], orbitTarget[1], orbitTarget[2]);
    const horiz = Math.cos(elev) * r;
    x = t.x + Math.sin(a) * horiz;
    z = t.z + Math.cos(a) * horiz;
    y = t.y + Math.sin(elev) * r;
    lookTarget.set(t.x, t.y + ly * 0.1, t.z);
  }

  const position = new THREE.Vector3(x, y, z);
  const lookPoint =
    mode === '2.5d' ? new THREE.Vector3(x, y, z - 1000) : lookTarget.clone();

  // yaw/pitch stay 0 in 2.5d (unused elsewhere)
  void yaw;
  void pitch;

  return {position, lookPoint, fov, mode};
}

export const CameraRig: React.FC<CameraRigProps> = (props) => {
  const frame = useCurrentFrame();
  const {durationInFrames} = useVideoConfig();
  const {camera} = useThree();

  const {position, lookPoint, fov, mode} = resolveCamera(frame, durationInFrames, props);

  const cam = camera as THREE.PerspectiveCamera;
  if (cam.isPerspectiveCamera) cam.fov = fov;
  camera.position.copy(position);
  if (mode === '2.5d') {
    camera.rotation.set(0, 0, 0); // yaw/pitch strictly locked
  } else {
    camera.rotation.set(-0.15, Math.atan2(position.x, position.z), 0, 'YXZ');
    camera.lookAt(lookPoint);
  }

  if (props.enableCollisionGuard) {
    const boxes = props.colliders ?? colliderRegistry.list();
    const {position: safe, hits} = guardCamera(camera.position, lookPoint, boxes, props.clearance ?? 0.8);
    if (hits.length) {
      camera.position.copy(safe);
      if (mode === '3d') camera.lookAt(lookPoint);
      const seen = new Set<string>();
      for (const hit of hits) {
        const sig = `${hit.kind}:${hit.name}`;
        if (seen.has(sig)) continue;
        seen.add(sig);
        console.warn(formatGuardWarning(frame, hit));
      }
    }
  }

  camera.updateProjectionMatrix();
  return null;
};

export default CameraRig;
