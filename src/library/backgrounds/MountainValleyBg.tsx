import React, {useMemo} from 'react';
import * as THREE from 'three';
import {useCurrentFrame} from 'remotion';
import {Collider} from '../camera/colliders';

/**
 * MountainValleyBg — Pahad + Maidan 2.5D diorama (Rule 2).
 *
 * Layers: sky -20 · sun -19 · clouds -17 · Pahad1 -14 · Pahad2 -11.5 ·
 *         Maidan -6 · (characters 0) · foreground grass +2.5
 *
 * Ground Anchor Rule: trees / rocks / house live in the MAIDAN z-zone
 * (-6 + 0.05 * n) so nothing slides when the camera moves.
 */

export interface MountainValleyBgProps {
  timeOfDay?: 'day' | 'dawn' | 'dusk';
  z?: number;
}

export const MAIDAN_Z = -6;

const mulberry32 = (seed: number) => () => {
  seed |= 0;
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

const gradientTexture = (stops: [number, string][], w = 16, h = 256) => {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const g = c.getContext('2d')!;
  const grad = g.createLinearGradient(0, 0, 0, h);
  stops.forEach(([o, col]) => grad.addColorStop(o, col));
  g.fillStyle = grad;
  g.fillRect(0, 0, w, h);
  return new THREE.CanvasTexture(c);
};

/* --------------------------------- shapes --------------------------------- */

const triangle = (w: number, h: number) => {
  const s = new THREE.Shape();
  s.moveTo(-w / 2, 0);
  s.lineTo(0, h);
  s.lineTo(w / 2, 0);
  s.closePath();
  return s;
};

const Mountain: React.FC<{
  x: number;
  baseY: number;
  w: number;
  h: number;
  color: string;
  z: number;
  idx: number;
  snow?: boolean;
}> = ({x, baseY, w, h, color, z, idx, snow}) => {
  const shape = useMemo(() => triangle(w, h), [w, h]);
  const cap = useMemo(() => triangle(w * 0.3, h * 0.24), [w, h]);
  return (
    <group position={[x, baseY, z]}>
      <mesh renderOrder={idx}>
        <shapeGeometry args={[shape]} />
        <meshBasicMaterial color={color} />
      </mesh>
      {snow && (
        // snow cap sits 0.05 in front of its mountain (never coplanar)
        <mesh position={[0, h - h * 0.24, 0.05]} renderOrder={400 + idx}>
          <shapeGeometry args={[cap]} />
          <meshBasicMaterial color="#eef4ff" />
        </mesh>
      )}
    </group>
  );
};

/** A tree anchored to the maidan surface (trunk z=0, canopy z=+0.05). */
const Tree: React.FC<{x: number; baseY: number; scale?: number; z: number; idx: number}> = ({
  x,
  baseY,
  scale = 1,
  z,
  idx,
}) => (
  <group position={[x, baseY, z]} scale={[scale, scale, scale]}>
    <mesh position={[0, 0.5, 0]} renderOrder={idx}>
      <planeGeometry args={[0.14, 1.0]} />
      <meshBasicMaterial color="#5a3a22" />
    </mesh>
    <mesh position={[0, 1.25, 0.05]} renderOrder={idx + 1}>
      <circleGeometry args={[0.62, 20]} />
      <meshBasicMaterial color="#2f6b3a" />
    </mesh>
    <mesh position={[0, 1.62, 0.1]} renderOrder={idx + 2}>
      <circleGeometry args={[0.42, 20]} />
      <meshBasicMaterial color="#3c8449" />
    </mesh>
  </group>
);

const Rock: React.FC<{x: number; baseY: number; r: number; z: number; idx: number}> = ({x, baseY, r, z, idx}) => (
  <mesh position={[x, baseY + r * 0.5, z]} renderOrder={idx}>
    <circleGeometry args={[r, 7]} />
    <meshBasicMaterial color="#8390a0" />
  </mesh>
);

const House: React.FC<{x: number; baseY: number; z: number; idx: number}> = ({x, baseY, z, idx}) => (
  <group position={[x, baseY, z]}>
    <mesh position={[0, 0.55, 0]} renderOrder={idx}>
      <planeGeometry args={[1.3, 1.1]} />
      <meshBasicMaterial color="#c9a06a" />
    </mesh>
    <mesh position={[0, 1.55, 0.05]} renderOrder={idx + 1}>
      <shapeGeometry args={[triangle(1.7, 0.9)]} />
      <meshBasicMaterial color="#8a4a3a" />
    </mesh>
    <mesh position={[0, 0.45, 0.1]} renderOrder={idx + 2}>
      <planeGeometry args={[0.34, 0.5]} />
      <meshBasicMaterial color="#3a2a1a" />
    </mesh>
  </group>
);

export const MountainValleyBg: React.FC<MountainValleyBgProps> = ({timeOfDay = 'day'}) => {
  const frame = useCurrentFrame();

  const skyTex = useMemo(
    () =>
      gradientTexture(
        timeOfDay === 'dawn'
          ? [[0, '#2a3a6a'], [0.5, '#e08a5a'], [1, '#f6d9a8']]
          : timeOfDay === 'dusk'
            ? [[0, '#1a2350'], [0.55, '#a05a70'], [1, '#f0a878']]
            : [[0, '#6fa8d8'], [0.55, '#bcdcf2'], [1, '#eef6fb']],
      ),
    [timeOfDay],
  );

  const fieldTex = useMemo(
    () => gradientTexture([[0, '#5b8f4a'], [0.35, '#6fa457'], [1, '#3f6b36']], 16, 64),
    [],
  );

  // deterministic mountain ranges
  const far = useMemo(() => {
    const rnd = mulberry32(7);
    return Array.from({length: 9}, (_, i) => ({
      x: -22 + i * 5.5,
      w: 7 + rnd() * 3,
      h: 5.5 + rnd() * 4,
      snow: i % 3 === 0,
    }));
  }, []);

  const near = useMemo(() => {
    const rnd = mulberry32(19);
    return Array.from({length: 7}, (_, i) => ({
      x: -20 + i * 6.6,
      w: 6.5 + rnd() * 3,
      h: 3.4 + rnd() * 2.6,
    }));
  }, []);

  const trees = useMemo(() => {
    const rnd = mulberry32(31);
    return Array.from({length: 6}, (_, i) => ({
      x: -6.5 + i * 2.7 + rnd() * 0.6,
      s: 0.85 + rnd() * 0.5,
    }));
  }, []);

  const clouds = useMemo(() => {
    const rnd = mulberry32(53);
    return Array.from({length: 4}, (_, i) => ({
      x: -8 + i * 5 + rnd() * 2,
      y: 1.4 + rnd() * 1.8,
      w: 2.2 + rnd() * 1.6,
    }));
  }, []);

  return (
    <group>
      {/* sky */}
      <mesh position={[0, 0, -20]}>
        <planeGeometry args={[60, 40]} />
        <meshBasicMaterial map={skyTex} depthWrite={false} toneMapped={false} />
      </mesh>

      {/* sun */}
      <mesh position={[5, 4.6, -19]} renderOrder={1}>
        <circleGeometry args={[1.1, 48]} />
        <meshBasicMaterial color={timeOfDay === 'day' ? '#fff6cc' : '#ffd9a0'} depthWrite={false} toneMapped={false} />
      </mesh>

      {/* clouds — clustered puffs, slow deterministic drift (frame-driven) */}
      {clouds.map((c, i) => {
        const parts: [number, number, number][] = [
          [0, 0, 1],
          [-c.w * 0.42, -0.16, 0.74],
          [c.w * 0.44, -0.2, 0.62],
        ];
        return (
          <group key={i} position={[c.x + Math.sin(frame * 0.01 + i) * 0.6, c.y, -17]}>
            {parts.map(([dx, dy, s], k) => (
              <mesh key={k} position={[dx, dy, k * 0.05]} renderOrder={2 + i * 3 + k}>
                <circleGeometry args={[c.w * 0.5 * s, 24]} />
                <meshBasicMaterial color="#ffffff" transparent opacity={0.9} depthWrite={false} toneMapped={false} />
              </mesh>
            ))}
          </group>
        );
      })}

      {/* Pahad 1 — far range at z = -14 */}
      {far.map((m, i) => (
        <Mountain
          key={i}
          x={m.x}
          baseY={-2.2}
          w={m.w}
          h={m.h}
          color="#7d93b8"
          z={-14}
          idx={i}
          snow={m.snow}
        />
      ))}

      {/* Pahad 2 — nearer, forested range at z = -11.5 */}
      {near.map((m, i) => (
        <Mountain key={i} x={m.x} baseY={-2.3} w={m.w} h={m.h} color="#466b52" z={-11.5} idx={20 + i} />
      ))}

      {/* Maidan — the field / ground at z = -6 */}
      <mesh position={[0, -9, MAIDAN_Z]} renderOrder={3}>
        <planeGeometry args={[60, 14]} />
        <meshBasicMaterial map={fieldTex} depthWrite={false} toneMapped={false} />
      </mesh>

      {/* Ground-anchored props — SAME z-zone as the maidan (Rule 2) */}
      <House x={2.4} baseY={-2.2} z={MAIDAN_Z + 0.05} idx={40} />
      <Rock x={-2.6} baseY={-2.1} r={0.45} z={MAIDAN_Z + 0.1} idx={45} />
      <Rock x={0.4} baseY={-2.05} r={0.3} z={MAIDAN_Z + 0.1} idx={46} />
      {trees.map((t, i) => (
        <Tree key={i} x={t.x} baseY={-2.2} scale={t.s} z={MAIDAN_Z + 0.15 + i * 0.05} idx={50 + i * 3} />
      ))}

      {/* foreground grass band +2.5 (near camera → bottom of frame) */}
      <mesh position={[0, -7.4, 2.5]} renderOrder={300}>
        <planeGeometry args={[44, 3]} />
        <meshBasicMaterial color="#2c4f28" depthWrite={false} />
      </mesh>
      {Array.from({length: 14}, (_, i) => (
        <mesh key={`g${i}`} position={[-5.2 + i * 0.8, -6.9, 2.55]} renderOrder={301 + i}>
          <planeGeometry args={[0.1, 0.8]} />
          <meshBasicMaterial color="#39672f" />
        </mesh>
      ))}

      {/* colliders (position guard only; these are backdrops, not "look walls") */}
      <Collider name="Pahad1" min={[-30, -3, -14.1]} max={[30, 12, -13.9]} />
      <Collider name="Pahad2" min={[-30, -3, -11.6]} max={[30, 12, -11.4]} />
      <Collider name="Maidan" min={[-30, -16, -6.1]} max={[30, -2, -5.9]} />
    </group>
  );
};

export default MountainValleyBg;
