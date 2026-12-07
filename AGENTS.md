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

## The seven hard rules (summary — the skill has full detail + code)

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
3. **Exact pivot rigging + parent-controlled child locks.** Limb pivot = parent
   `<group position={[jointX, jointY, z]}>`; the child mesh sits at
   `[0, -length / 2, 0]` so the joint never gaps. Every parent declares a
   `childLock` for its child (`solveBoneChain`): `free` range (shoulder→elbow
   `[0°, 145°]`, hip→knee `[-140°, 0°]`), `rigidLock` child local `0°` (weapon
   hold) or `worldStabilize` (knee→ankle stays flat on the ground). Out-of-range
   requests are clamped and log `⚠️ Child Rotation Lock Warning: [parent] locked
   [child] …`. `walk` = pelvis bounce + lateral weight shift + heel→toe roll +
   opposite arm/leg counter-swing — never a rope swing.
4. **Deterministic Matter.js + two-bone IK reach guard.** `matter-js`:
   `frictionAir: 0.0005`, `damping: 0`, `gravity: 0.1`, step in sub-steps of
   ≤ `16.67 ms` — and **bake once, sample by frame** (never step live during
   render). Targets beyond the pins straight-lock (`allowStretch: false`) or
   stretch ≤ `1.15×`, always logging
   `⚠️ Bone Reach Warning: Target exceeds pin distance`. Warnings are returned
   from the solvers too (browser console is not forwarded to the CLI) — show
   them behind a `showDebugHud` prop, default `false`. Throwable props use
   **`<DetachableProp>`** (world-coordinate handoff: rides the joint until
   `releaseFrame`, then flies `flightFn` with a zero-pop seam; optional
   `reattachFrame`), and **`<BowRig>`** (`src/library/props/`) = 2 fixed tip
   pins + 1 movable nock pin → a `<`-shaped 2-segment string, an arrow + draw-hand
   **double delink**, and a `sin(t·45)·exp(−t·8)` string twang. `BaseHero` drives
   **both arms independently** (`ikTarget`/`armR` draw + `ikTargetL`/`armL` grip)
   so a held bow rides the hand. All live in `src/library/physics/` (+ `props/`).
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
7. **Frontal theater-stage lighting + anti-cardboard shadows.** Key light lives
   only in the frontal cone — yaw `−12°…+12°`, elevation `10°…+25°`, Z `+10…+15`
   — so a 2.5D plane never casts a thin "cardboard edge" shadow (out-of-cone is
   clamped + logs `⚠️ Light Angle Warning: Clamped to frontal stage cone to
   prevent cardboard edge shadow`). Every flat 2D caster needs **`castShadow` +
   `shadowSide={THREE.DoubleSide}`** (a single-sided plane is culled in the
   shadow pass and casts nothing); textured cutouts also need a
   `customDepthMaterial` (`MeshDepthMaterial` + `alphaTest: 0.5`) to cast a
   silhouette, not a rectangle. Warm palette: ambient `#fff5e4 ×0.65` + frontal
   `directionalLight #ffe4b5 ×1.2`; soft `<ContactShadow>` at `groundY + 0.02`
   scales with the pelvis bounce. All in `src/library/lighting/`.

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
src/library/props/        # weapon/prop rigs (<BowRig>)
src/library/camera/       # CameraRig + Colliders (collision guard)
src/library/physics/      # Matter.js bake, child locks, IK reach guard, FABRIK, <DetachableProp>
src/library/lighting/     # <StageLight> frontal cone + silhouette/contact shadows
src/scenes/               # <WorldStage/> + <CameraDirector/>
public/models/            # 3D assets served via staticFile()
```
