import React from 'react';
import * as THREE from 'three';

/**
 * lighting/ — Folk-Puppet / Theater-Stage lighting (Rule 7).
 *
 * 2.5D planes are flat cardboard: a light coming from the side or from above
 * renders a thin, ugly "cardboard edge" shadow. <StageLight /> therefore keeps
 * the key light inside a strict FRONTAL CONE in front of the audience:
 *
 *   horizontal yaw : -12° … +12°   (never side-lit)
 *   elevation      : +10° … +25°   (never top-down)
 *   distance (Z)   : +10 … +15     (always audience side)
 *
 * Every out-of-cone value is clamped and logged:
 *   ⚠️ Light Angle Warning: Clamped to frontal stage cone to prevent cardboard edge shadow
 *
 * Also exported:
 *  - <ContactShadow />                  soft radial shadow under the feet
 *  - makeSilhouetteDepthMaterial()      MeshDepthMaterial + alphaTest 0.5 so a
 *                                       cutout casts its exact silhouette, not a box
 */

export const FRONTAL_CONE = {
  yawMinDeg: -12,
  yawMaxDeg: 12,
  elevMinDeg: 10,
  elevMaxDeg: 25,
  zMin: 10,
  zMax: 15,
} as const;

export const STAGE_PALETTE = {
  ambient: '#fff5e4',
  ambientIntensity: 0.65,
  sun: '#ffe4b5',
  sunIntensity: 1.2,
} as const;

export const LIGHT_WARNING =
  '⚠️ Light Angle Warning: Clamped to frontal stage cone to prevent cardboard edge shadow';

const logged = new Set<string>();

const warnOnce = (key: string, message: string) => {
  if (logged.has(key)) return;
  logged.add(key);
  console.warn(message);
};

export const resetLightWarningLog = () => logged.clear();

const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));
const round = (v: number) => Math.round(v * 10) / 10;

/* ------------------------------ resolve + clamp ---------------------------- */

export interface StageLightInput {
  yawDeg?: number;
  elevationDeg?: number;
  z?: number;
  log?: boolean;
}

export interface ResolvedStageLight {
  yawDeg: number;
  elevationDeg: number;
  z: number;
  clampedYaw: boolean;
  clampedElevation: boolean;
  clampedZ: boolean;
  warnings: string[];
}

/** Pure: clamp any requested light pose into the frontal stage cone. */
export function resolveStageLight(input: StageLightInput = {}): ResolvedStageLight {
  const yawDeg = input.yawDeg ?? 0;
  const elevationDeg = input.elevationDeg ?? 18;
  const z = input.z ?? 12;

  const cYaw = clamp(yawDeg, FRONTAL_CONE.yawMinDeg, FRONTAL_CONE.yawMaxDeg);
  const cElev = clamp(elevationDeg, FRONTAL_CONE.elevMinDeg, FRONTAL_CONE.elevMaxDeg);
  const cZ = clamp(z, FRONTAL_CONE.zMin, FRONTAL_CONE.zMax);

  const warnings: string[] = [];
  if (cYaw !== yawDeg) {
    warnings.push(
      `${LIGHT_WARNING} (yaw ${round(yawDeg)}° → ${round(cYaw)}°, limit [${FRONTAL_CONE.yawMinDeg}°, ${FRONTAL_CONE.yawMaxDeg}°])`,
    );
  }
  if (cElev !== elevationDeg) {
    warnings.push(
      `${LIGHT_WARNING} (elevation ${round(elevationDeg)}° → ${round(cElev)}°, limit [${FRONTAL_CONE.elevMinDeg}°, ${FRONTAL_CONE.elevMaxDeg}°])`,
    );
  }
  if (cZ !== z) {
    warnings.push(
      `${LIGHT_WARNING} (Z ${round(z)} → ${round(cZ)}, limit [+${FRONTAL_CONE.zMin}, +${FRONTAL_CONE.zMax}])`,
    );
  }

  if (input.log ?? true) {
    for (const w of warnings) warnOnce(w, w);
  }

  return {
    yawDeg: cYaw,
    elevationDeg: cElev,
    z: cZ,
    clampedYaw: cYaw !== yawDeg,
    clampedElevation: cElev !== elevationDeg,
    clampedZ: cZ !== z,
    warnings,
  };
}

/** Light position for a clamped frontal pose (audience side, +Z). */
export function stageLightPosition(
  resolved: ResolvedStageLight,
  aim: [number, number, number],
): [number, number, number] {
  const yaw = (resolved.yawDeg * Math.PI) / 180;
  const elev = (resolved.elevationDeg * Math.PI) / 180;
  const horiz = Math.cos(elev) * resolved.z;
  return [
    aim[0] + Math.sin(yaw) * horiz,
    aim[1] + Math.sin(elev) * resolved.z,
    aim[2] + Math.cos(yaw) * horiz,
  ];
}

/* ------------------------------ <StageLight /> ---------------------------- */

export interface StageLightProps extends StageLightInput {
  /** Where the key light aims (the cast). Default `[0, -2, 0]`. */
  aim?: [number, number, number];
  ambientColor?: string;
  ambientIntensity?: number;
  sunColor?: string;
  sunIntensity?: number;
  castShadow?: boolean;
  shadowMapSize?: number;
  shadowCameraSize?: number;
  /** Shadow softness (PCFSoft). */
  shadowRadius?: number;
}

/**
 * Warm puppet-stage lighting: a warm ambient fill + a frontal warm key light
 * that can never leave the frontal cone (Rule 7).
 */
export const StageLight: React.FC<StageLightProps> = ({
  aim = [0, -2, 0],
  yawDeg,
  elevationDeg,
  z,
  log,
  ambientColor = STAGE_PALETTE.ambient,
  ambientIntensity = STAGE_PALETTE.ambientIntensity,
  sunColor = STAGE_PALETTE.sun,
  sunIntensity = STAGE_PALETTE.sunIntensity,
  castShadow = true,
  shadowMapSize = 2048,
  shadowCameraSize = 14,
  shadowRadius = 4,
}) => {
  const resolved = resolveStageLight({yawDeg, elevationDeg, z, log});
  const position = stageLightPosition(resolved, aim);

  return (
    <>
      <ambientLight color={ambientColor} intensity={ambientIntensity} />
      <directionalLight
        color={sunColor}
        intensity={sunIntensity}
        position={position}
        target-position={aim}
        castShadow={castShadow}
        shadow-mapSize-width={shadowMapSize}
        shadow-mapSize-height={shadowMapSize}
        shadow-radius={shadowRadius}
        shadow-bias={-0.0005}
        shadow-camera-left={-shadowCameraSize}
        shadow-camera-right={shadowCameraSize}
        shadow-camera-top={shadowCameraSize}
        shadow-camera-bottom={-shadowCameraSize}
        shadow-camera-near={0.1}
        shadow-camera-far={60}
      />
    </>
  );
};

/* ---------------------------- <ContactShadow /> --------------------------- */

export interface ContactShadowProps {
  /** World X of the feet. */
  x?: number;
  /** Ground Y — the shadow sits at `y + 0.02` (Rule 7). */
  y: number;
  z?: number;
  radius?: number;
  opacity?: number;
  color?: string;
  /** 0…1 pelvis bounce: the shadow grows + lightens as the body lifts. */
  bounce?: number;
}

/** Soft radial contact shadow that scales subtly with the pelvis bounce. */
export const ContactShadow: React.FC<ContactShadowProps> = ({
  x = 0,
  y,
  z = 0,
  radius = 0.6,
  opacity = 0.42,
  color = '#1a1206',
  bounce = 0,
}) => {
  const texture = React.useMemo(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 128;
    canvas.height = 128;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
      g.addColorStop(0, 'rgba(0,0,0,0.9)');
      g.addColorStop(0.5, 'rgba(0,0,0,0.4)');
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 128, 128);
    }
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }, []);

  const b = clamp(bounce, 0, 1);
  const scale = radius * (1 + 0.3 * b);
  const fade = opacity * (1 - 0.45 * b);

  return (
    <mesh position={[x, y + 0.02, z]} rotation={[-Math.PI / 2, 0, 0]} renderOrder={-1}>
      <planeGeometry args={[scale * 2, scale * 2]} />
      <meshBasicMaterial
        map={texture}
        color={color}
        transparent
        opacity={fade}
        depthWrite={false}
        toneMapped={false}
      />
    </mesh>
  );
};

/* ------------------------- silhouette shadow material --------------------- */

export const SILHOUETTE_ALPHA_TEST = 0.5;

/**
 * Every 2D cutout that has `castShadow` MUST also get this as its
 * `customDepthMaterial`, otherwise the shadow is the full rectangle (a
 * cardboard box) instead of the sprite silhouette.
 */
export function makeSilhouetteDepthMaterial(opts: {
  map?: THREE.Texture | null;
  alphaTest?: number;
} = {}): THREE.MeshDepthMaterial {
  return new THREE.MeshDepthMaterial({
    depthPacking: THREE.RGBADepthPacking,
    alphaTest: opts.alphaTest ?? SILHOUETTE_ALPHA_TEST,
    map: opts.map ?? null,
  });
}

/** React hook: memoised silhouette depth material for a cutout texture. */
export function useSilhouetteDepthMaterial(
  map?: THREE.Texture | null,
  alphaTest: number = SILHOUETTE_ALPHA_TEST,
): THREE.MeshDepthMaterial {
  return React.useMemo(() => makeSilhouetteDepthMaterial({map, alphaTest}), [map, alphaTest]);
}

export default StageLight;