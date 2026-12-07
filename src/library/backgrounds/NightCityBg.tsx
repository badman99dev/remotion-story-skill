import React, {useMemo} from 'react';
import * as THREE from 'three';

/**
 * NightCityBg — reusable multi-layer 2.5D background (Rule 2: zero Z-fighting).
 * Depth layers: sky -20, moon -19, far city -12, mid city -5, street -1.5,
 * foreground +2.5. Every building in a row gets its own 0.05 Z step.
 */

export interface BackgroundProps {
  timeOfDay?: 'night' | 'dusk';
  variant?: string;
  z?: number;
}

/** Seeded RNG (Rule 1: never Math.random in a render). */
const mulberry32 = (seed: number) => () => {
  seed |= 0;
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

interface Building {
  x: number;
  w: number;
  h: number;
}

const makeRow = (seed: number, count: number, span: number, minH: number, maxH: number): Building[] => {
  const rnd = mulberry32(seed);
  const step = span / count;
  return Array.from({length: count}, (_, i) => ({
    x: -span / 2 + step * (i + 0.5),
    w: step * (0.6 + rnd() * 0.3),
    h: minH + rnd() * (maxH - minH),
  }));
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

const BuildingRow: React.FC<{
  groupZ: number;
  baseY: number;
  seed: number;
  count: number;
  span: number;
  minH: number;
  maxH: number;
  color: string;
  lit?: boolean;
}> = ({groupZ, baseY, seed, count, span, minH, maxH, color, lit}) => {
  const row = useMemo(() => makeRow(seed, count, span, minH, maxH), [seed, count, span, minH, maxH]);
  return (
    <group position={[0, 0, groupZ]}>
      {row.map((b, i) => (
        <group key={i} position={[b.x, baseY + b.h / 2, i * 0.05]}>
          <mesh renderOrder={i}>
            <planeGeometry args={[b.w, b.h]} />
            <meshBasicMaterial color={color} />
          </mesh>
          {lit &&
            Array.from({length: 3}, (_, k) => (
              <mesh key={k} position={[0, -b.h / 2 + 0.6 + k * (b.h / 3.4), 0.05]} renderOrder={100 + i}>
                <planeGeometry args={[b.w * 0.34, 0.28]} />
                <meshBasicMaterial color="#ffd479" transparent opacity={0.75} depthWrite={false} toneMapped={false} />
              </mesh>
            ))}
        </group>
      ))}
    </group>
  );
};

export const NightCityBg: React.FC<BackgroundProps> = ({timeOfDay = 'night', z = 0}) => {
  const skyTex = useMemo(
    () =>
      gradientTexture(
        timeOfDay === 'dusk'
          ? [[0, '#241640'], [0.5, '#7a3b5c'], [1, '#2a1a2e']]
          : [[0, '#0b1430'], [0.55, '#3a2a58'], [1, '#0a1020']],
      ),
    [timeOfDay],
  );

  return (
    <group position={[0, 0, z]}>
      {/* sky */}
      <mesh position={[0, -1, -20]}>
        <planeGeometry args={[26, 34]} />
        <meshBasicMaterial map={skyTex} depthWrite={false} toneMapped={false} />
      </mesh>

      {/* moon (own Z, never coplanar with sky) */}
      <mesh position={[3.2, 3.6, -19]} renderOrder={1}>
        <circleGeometry args={[0.75, 48]} />
        <meshBasicMaterial color="#ffe9b0" depthWrite={false} toneMapped={false} />
      </mesh>

      {/* far city */}
      <BuildingRow
        groupZ={-12}
        baseY={-4.6}
        seed={11}
        count={9}
        span={30}
        minH={4}
        maxH={9}
        color="#141f3a"
        lit
      />

      {/* mid city */}
      <BuildingRow
        groupZ={-5}
        baseY={-4.2}
        seed={23}
        count={7}
        span={24}
        minH={2.6}
        maxH={6.2}
        color="#0f1a30"
        lit
      />

      {/* street (behind the character stage) */}
      <mesh position={[0, -6.0, -1.5]} renderOrder={5}>
        <planeGeometry args={[26, 5.2]} />
        <meshBasicMaterial color="#070b16" />
      </mesh>
      {/* curb strip — 0.05 in front of the street, never coplanar */}
      <mesh position={[0, -3.42, -1.45]} renderOrder={6}>
        <planeGeometry args={[26, 0.16]} />
        <meshBasicMaterial color="#1c2740" />
      </mesh>

      {/* foreground poles (closer than the stage → real parallax) */}
      {[-4.2, 4.2].map((x, i) => (
        <group key={i} position={[x, 0, 2.5]}>
          <mesh position={[0, -2.4, 0]} renderOrder={20 + i}>
            <planeGeometry args={[0.12, 6]} />
            <meshBasicMaterial color="#0d1526" />
          </mesh>
          <mesh position={[0, 0.7, 0.05]} renderOrder={22 + i}>
            <circleGeometry args={[0.28, 24]} />
            <meshBasicMaterial color="#ffe9b0" transparent opacity={0.5} depthWrite={false} toneMapped={false} />
          </mesh>
        </group>
      ))}
    </group>
  );
};

export default NightCityBg;