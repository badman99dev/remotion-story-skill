# Pre-flight checklist

Run `scripts/preflight.sh <project>` first (automates the starred items), then
check the rest by eye on stills.

**Determinism**
- [ ] ★ No `useFrame`, rAF, `Date.now`, unseeded `Math.random`.
- [ ] Physics baked at module scope and sampled by frame; IK is pure math.

**Depth**
- [ ] No two planes share a Z; overlaps ≥ 0.05; transparent materials `depthWrite={false}`.
- [ ] Grounded props share their surface's Z zone (+0.05).
- [ ] VFX are separate additive planes at `charZ ± 0.05`.

**Rig & motion**
- [ ] Limb pivots on a `<group>` at the joint; mesh offset `-length/2`; child group `z+0.05`.
- [ ] Every child joint limited by a parent `childLock` via `solveBoneChain`.
- [ ] Walk has pelvis bob + weight shift + heel→toe roll + counter-swing; feet don't skate.
- [ ] Idle clip exists (no frozen characters).
- [ ] IK: no `Bone Reach Warning` / `Child Rotation Lock Warning` left.
- [ ] Throwables use `<DetachableProp>` with pure `attachTo`/`flightFn`; no pop at release.
- [ ] Two-hand props bind both hands; held item's grip point matches the hand's grip point (checked on stills, incl. `facing = -1`).
- [ ] Holder changes (pick-up, hand-over, release, catch) are pure functions of frame with no pop.

**Quality (always on)**
- [ ] Every character breathes and blinks (staggered), even when idle.
- [ ] No empty background on any side the camera reaches (sky, sun/moon, clouds, full-width horizon).
- [ ] Assembled characters and complex 3D models have screenshots from several angles/poses, inspected and fixed.
- [ ] Sprites/trees/characters are in `<Billboard>` when the camera orbits or moves off-axis.
- [ ] Imported models/images: no spaces in `public/` file names, preloaded before mounting `<ThreeCanvas>`, first render with `--bundle-cache=false`.

**Camera & light**
- [ ] Scene = `WorldStage` (no camera code) + `CameraDirector`.
- [ ] Smooth bezier moves; `2.5d` unless truly 3D; collision guard on; no `[CameraGuard]` warnings.
- [ ] Key light inside the frontal cone; no `Light Angle Warning`.
- [ ] 2D casters have `castShadow` + `shadowSide=DoubleSide`; textured ones use the silhouette depth material.
- [ ] Lit surfaces are `meshStandardMaterial` + `receiveShadow`; `<ContactShadow>` under feet; canvas has `shadows`.

**Project hygiene**
- [ ] ★ All `remotion`/`@remotion/*` same exact version.
- [ ] ★ `tsc --noEmit` clean.
- [ ] Debug HUD / pins off in the final composition.
- [ ] No white-out: matte surfaces `envMapIntensity={0}`, `scene.environmentIntensity` capped, no extra main lights on `StageLight` (checked on a mid-orbit still).
- [ ] ★ Art lives in `src/library/`, not inline in scenes.
- [ ] Audio-driven timing comes from `buildTimeline`, not literals.
- [ ] Looked at stills of the opening, each beat, and the last frame.
