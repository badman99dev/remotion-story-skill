import React from 'react';
import * as THREE from 'three';

/**
 * Collider registry — environment meshes/walls/mountains publish their world
 * bounding box here so <CameraRig enableCollisionGuard> can detect camera
 * clipping (Rule 6). Remotion mounts the scene before rendering frames, so the
 * registry is stable and the check stays deterministic.
 */

export interface ColliderBox {
  name: string;
  box: THREE.Box3;
  /** If true, the look-ray check also tests this box (use for near walls). */
  blocksLook?: boolean;
}

class ColliderRegistry {
  private items = new Map<string, {box: THREE.Box3; blocksLook: boolean}>();

  register(name: string, box: THREE.Box3, blocksLook = false) {
    this.items.set(name, {box, blocksLook});
  }

  unregister(name: string) {
    this.items.delete(name);
  }

  clear() {
    this.items.clear();
  }

  list(): ColliderBox[] {
    return Array.from(this.items, ([name, {box, blocksLook}]) => ({name, box, blocksLook}));
  }
}

export const colliderRegistry = new ColliderRegistry();

export interface ColliderProps {
  /** Human-readable name shown in the [CameraGuard] warning. */
  name: string;
  min: [number, number, number];
  max: [number, number, number];
  /** Also test this box in the look-ray check (near walls/canyons). */
  blocksLook?: boolean;
}

/** Invisible component that publishes an axis-aligned Box3 as a collider. */
export const Collider: React.FC<ColliderProps> = ({name, min, max, blocksLook = false}) => {
  // Register SYNCHRONOUSLY during render: <CameraRig> reads the registry in the
  // same render pass, so the guard sees every collider on frame 0. Idempotent.
  colliderRegistry.register(
    name,
    new THREE.Box3(new THREE.Vector3(min[0], min[1], min[2]), new THREE.Vector3(max[0], max[1], max[2])),
    blocksLook,
  );
  React.useEffect(() => {
    return () => colliderRegistry.unregister(name);
  }, [name]);
  return null;
};
