import React, {useRef} from 'react';
import {useFrame} from '@react-three/fiber';
import * as THREE from 'three';

export type BillboardMode = 'cylindrical' | 'spherical';

export interface BillboardProps {
  /**
   * 'cylindrical' = Y-axis only (keeps upright on ground, ideal for trees, characters, signs).
   * 'spherical'   = Full 3D quaternion copy (faces camera on all axes, ideal for particles, icons, HUD sprites).
   */
  mode?: BillboardMode;
  position?: [number, number, number];
  scale?: number | [number, number, number];
  children: React.ReactNode;
}

const _worldPos = new THREE.Vector3();

export const Billboard: React.FC<BillboardProps> = ({
  mode = 'cylindrical',
  position = [0, 0, 0],
  scale = 1,
  children,
}) => {
  const groupRef = useRef<THREE.Group>(null);

  useFrame(({camera}) => {
    const group = groupRef.current;
    if (!group) return;

    if (mode === 'spherical') {
      group.quaternion.copy(camera.quaternion);
    } else {
      group.getWorldPosition(_worldPos);
      const dx = camera.position.x - _worldPos.x;
      const dz = camera.position.z - _worldPos.z;
      group.rotation.set(0, Math.atan2(dx, dz), 0);
    }
  });

  return (
    <group ref={groupRef} position={position} scale={scale}>
      {children}
    </group>
  );
};
