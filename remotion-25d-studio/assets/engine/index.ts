/**
 * Engine barrel — mechanics only (math, camera, lighting, VFX, prop rigs).
 * No characters, no backgrounds: those are art and live in the PROJECT's
 * own src/library/, built per story (see references/character-design.md).
 */
export * from './physics';
export {CameraRig, Collider, colliderRegistry, guardCamera, formatGuardWarning, GuardHud, resolveCamera} from './camera';
export {
  StageLight, ContactShadow, resolveStageLight, stageLightPosition,
  makeSilhouetteDepthMaterial, useSilhouetteDepthMaterial, resetLightWarningLog,
  FRONTAL_CONE, STAGE_PALETTE, LIGHT_WARNING, SILHOUETTE_ALPHA_TEST,
} from './lighting';
export {Billboard, BowRig, solveBowRig, dist3} from './props';
export type {BillboardMode, BillboardProps} from './props';
export {AuraGlow} from './vfx/AuraGlow';
export {charToWorld, worldToChar, fkChain} from './rig/space';
export type {Placement, V2, V3} from './rig/space';
export {buildTimeline} from './timeline';
export type {DialogueLine, TimedLine, Timeline} from './timeline';
