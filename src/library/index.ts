export {
  BaseHero,
  solveHeroRig,
  solveHeroArmIK,
  solveHeroArmIKL,
  solveHeroArmIKFor,
  heroHandWorld,
  heroArmFK,
  heroRightArmFK,
  worldToHeroPelvis,
  HERO_PELVIS_Y,
  HERO_ARM,
} from './characters/BaseHero';
export type {CharacterProps, Pose, HeroRigResult, HeroArmIK} from './characters/BaseHero';

export {BowRig, solveBowRig} from './props';
export type {BowRigProps, BowSolveOptions, BowState, LocalSegment} from './props';

export {STYLES, getStyle, AuraGlow} from './styles';
export type {Style, AuraGlowProps} from './styles';

export {
  StageLight,
  ContactShadow,
  resolveStageLight,
  stageLightPosition,
  makeSilhouetteDepthMaterial,
  useSilhouetteDepthMaterial,
  resetLightWarningLog,
  FRONTAL_CONE,
  STAGE_PALETTE,
  LIGHT_WARNING,
  SILHOUETTE_ALPHA_TEST,
} from './lighting';
export type {
  StageLightProps,
  StageLightInput,
  ResolvedStageLight,
  ContactShadowProps,
} from './lighting';

export {NightCityBg} from './backgrounds/NightCityBg';
export type {BackgroundProps} from './backgrounds/NightCityBg';
export {MountainValleyBg, MAIDAN_Z} from './backgrounds/MountainValleyBg';
export type {MountainValleyBgProps} from './backgrounds/MountainValleyBg';

export {CameraRig, Collider, colliderRegistry, guardCamera, formatGuardWarning, guardLog, GuardHud, resolveCamera} from './camera';
export type {
  CameraMode,
  CameraPreset,
  CameraRigProps,
  ResolvedCamera,
  ColliderBox,
  ColliderProps,
  CameraHit,
  GuardResult,
} from './camera';

export {
  solveBoneChain,
  solveTwoBoneIK,
  solveTwoBoneIKRig,
  fk2BoneMatter,
  fk2BoneRig,
  fabrik,
  bakePendulum,
  samplePendulum,
  clampDeg,
  degToRad,
  radToDeg,
  emitPhysicsWarning,
  resetPhysicsWarningLog,
  DetachableProp,
  resolveDetachableProp,
} from './physics';
export type {
  Vec2,
  ChildLock,
  ChildLockMode,
  JointNode,
  SolvedJoint,
  BoneChainResult,
  IKOptions,
  ReachGuard,
  TwoBoneSolution,
  RigIKSolution,
  PendulumOptions,
  PendulumBake,
  Vec3Tuple,
  AttachSample,
  AttachFn,
  FlightFn,
  DetachPhase,
  DetachableState,
  DetachableResolveOptions,
  DetachablePropProps,
} from './physics';