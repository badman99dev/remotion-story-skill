export {BaseHero} from './characters/BaseHero';
export type {CharacterProps} from './characters/BaseHero';

export {STYLES, getStyle, AuraGlow} from './styles';
export type {Style, AuraGlowProps} from './styles';

export {NightCityBg} from './backgrounds/NightCityBg';
export type {BackgroundProps} from './backgrounds/NightCityBg';
export {MountainValleyBg, MAIDAN_Z} from './backgrounds/MountainValleyBg';
export type {MountainValleyBgProps} from './backgrounds/MountainValleyBg';

export {CameraRig, Collider, colliderRegistry, guardCamera, formatGuardWarning, guardLog, GuardHud} from './camera';
export type {
  CameraMode,
  CameraPreset,
  CameraRigProps,
  ColliderBox,
  ColliderProps,
  CameraHit,
  GuardResult,
} from './camera';

export {solveTwoBoneIK, fabrik, bakePendulum, samplePendulum} from './physics';
export type {
  Vec2,
  TwoBoneSolution,
  PendulumOptions,
  PendulumBake,
} from './physics';
