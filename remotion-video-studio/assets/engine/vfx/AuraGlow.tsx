import React from 'react';
import * as THREE from 'three';

/**
 * AuraGlow — non-destructive VFX (Rule 2).
 * Never touches the character mesh: it is a SEPARATE additive plane placed at
 * charZ - 0.05 (behind → divine glow / aura) or charZ + 0.05 (in front → rim).
 */

export interface AuraGlowProps {
  color?: string;
  radius?: number;
  opacity?: number;
  /** Character plane Z (default 0 = Rule 2 stage). */
  charZ?: number;
  position?: [number, number];
  /** true → behind the character (aura); false → in front (rim-light). */
  behind?: boolean;
}

export const AuraGlow: React.FC<AuraGlowProps> = ({
  color = '#66ccff',
  radius = 1.1,
  opacity = 0.55,
  charZ = 0,
  position = [0, 0],
  behind = true,
}) => {
  const z = behind ? charZ - 0.05 : charZ + 0.05;
  return (
    <mesh position={[position[0], position[1], z]} renderOrder={behind ? -1 : 100}>
      <circleGeometry args={[radius, 48]} />
      <meshBasicMaterial
        color={color}
        transparent
        opacity={opacity}
        blending={THREE.AdditiveBlending}
        depthWrite={false}
        toneMapped={false}
      />
    </mesh>
  );
};
