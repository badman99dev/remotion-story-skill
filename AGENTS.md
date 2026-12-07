# AGENTS.md — remotion-25d-studio

This repo builds **deterministic** 2D / 2.5D / 3D character-animation videos with
**Remotion** and a reusable **Character / Background / Model / Camera / Physics**
library.

## MANDATORY first step (every task)

Before writing or editing ANY code for a character, background, camera move, 3D
model, scene, or physics/IK work, you MUST:

1. **Load and follow** `.opencode/skills/remotion-25d-studio/SKILL.md`.
2. **Reuse** existing components from `src/library/` — never redraw art or re-rig
   a character inline inside a scene.
3. If a needed character/background/model does not exist, create it in
   `src/library/` following the skill's standard prop contracts, then import it.

## The six hard rules (summary — the skill has full detail + code)

1. **Zero `useFrame`.** Drive every motion from `useCurrentFrame()` /
   `useVideoConfig()` / `interpolate()` / `spring()`. Never `useFrame`,
   `requestAnimationFrame`, `Date.now()`, `performance.now()`, or un-seeded
   `Math.random()`. Remotion renders frames in parallel — stateful or
   wall-clock motion breaks the render. Skinned assets → `mixer.setTime(frame/fps)`.
2. **2.5D diorama / zero Z-fighting.** The world is a stack of 2D planes in 3D
   space. No two planes share a Z; every overlap gets ≥ `0.05` Z-offset and
   transparent materials set `depthWrite={false}`. Layers: Sky `-20`, FarBG
   `-12`, MidBG `-5`, Character `0`, Foreground `+2.5`. **Ground Anchor Rule:**
   objects standing on a surface live in that surface's Z-zone at `+0.05`.
   **Non-destructive VFX:** glow/aura/rim = a separate additive plane at
   `charZ ± 0.05`; never modify the character mesh.
3. **Exact pivot rigging.** Limb pivot = parent `<group position={[jointX, jointY, z]}>`;
   the child mesh sits at `[0, -length / 2, 0]` so the joint never gaps.
4. **Deterministic Matter.js + two-bone IK.** `matter-js`: `frictionAir: 0.0005`,
   `damping: 0`, step with `Matter.Engine.update(engine, 1000 / fps)` — and
   **bake once, sample by frame** (never step live during render). Limb targets
   via `solveTwoBoneIK(...)`. Both live in `src/library/physics/`.
5. **Reusable library.** Art lives in `src/library/{characters,styles,backgrounds,models,camera,physics}/`,
   never inline in a scene. `characters/` = skeleton/rig only; `styles/` = visual
   skins/art-styles on top of a rig.
6. **Stage-first, camera-last (3 phases).** Phase 1 diorama + cast → Phase 2
   animate the whole story on `<Sequence>`s in world coordinates (verify on a
   static wide camera) → Phase 3 record. Every scene file is written in two
   parts: `<WorldStage />` (**zero camera code**) and `<CameraDirector />`
   (`<CameraRig mode="2.5d" enableCollisionGuard />`) added **last**. Never fake
   character motion to fit the camera. Camera: smooth `Easing.bezier` curves
   only (never linear), `2.5d` mode locks yaw/pitch to `0`, pin `camera.fov = 50`.

## Commands

```bash
npm install
npx remotion browser ensure                          # first run: fetch headless chrome
npx remotion studio src/index.ts                     # preview
npx remotion render src/index.ts <Comp> out/<name>.mp4
```

## Layout

```
src/library/characters/   # reusable rigged characters (skeleton only)
src/library/styles/       # visual skins / art-styles on top of a rig
src/library/backgrounds/  # multi-layer Z-depth dioramas
src/library/models/       # 3D (.glb/.gltf/.obj+.mtl) wrappers
src/library/camera/       # CameraRig + Colliders (collision guard)
src/library/physics/      # Matter.js bake, two-bone IK, FABRIK
src/scenes/               # <WorldStage/> + <CameraDirector/>
public/models/            # 3D assets served via staticFile()
```
