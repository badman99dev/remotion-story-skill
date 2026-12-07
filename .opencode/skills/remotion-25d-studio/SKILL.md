---
name: remotion-25d-studio
description: >-
  MANDATORY for any character animation, background, camera, 2D/2.5D/3D scene,
  3D model, or physics/IK work inside this Remotion project. The six hard rules:
  (1) zero useFrame — frame-pure only; (2) zero Z-fighting 2.5D depth standard;
  (3) exact pivot rigging; (4) deterministic baked Matter.js + two-bone IK;
  (5) reusable src/library structure; (6) camera-last workflow. Load and follow
  this BEFORE writing or editing any animation code so every video reuses the
  same Character/Background/Camera library instead of rebuilding art.
---

# Remotion 2.5D Studio — Agent Skill

> **Hinglish:** Ek baar character/background banao, hamesha reuse karo. Render
> hamesha deterministic rahe — har motion sirf `useCurrentFrame()` se, kabhi
> `useFrame()`/`Date.now()`/`Math.random()` se nahi.

## When this skill MUST be loaded

Before ANY task involving: character rig/animation · background · camera move ·
3D model (`.glb`/`.gltf`/`.obj`) · physics / IK / pendulum / rope / chain ·
scene assembly.

## Folder layout (project root)

```
.opencode/skills/remotion-25d-studio/SKILL.md   ← this file
AGENTS.md
src/library/
  characters/     reusable rigged characters   (Rule 5 — skeleton only)
  styles/         visual skins / art-styles    (Rule 5 — on top of a rig)
  backgrounds/    multi-layer Z-depth dioramas (Rule 5)
  models/         .glb/.gltf/.obj wrappers     (Rule 5)
  camera/         <CameraRig> + Colliders      (Rule 6)
  physics/        Matter.js bake + 2-bone IK   (Rule 4)
src/scenes/       scene assembly
public/models/    3D assets served via staticFile()
```

## Bugs this skill permanently prevents

| Bug seen in testing | Root cause | Fixed by |
| --- | --- | --- |
| Buildings flicker (Z-fighting) | two overlapping planes on the **same Z** | **Rule 2** — min `0.05` Z gap + `depthWrite={false}` |
| Arm detaches from shoulder | mesh centered on the joint, no `-length/2` offset | **Rule 3** — pivot group + child at `[0, -length/2, 0]` |
| Pendulum stops too fast | near-zero angular energy lost, tiny start angle | **Rule 4** — `frictionAir: 0.002` + start ≥ `35°` |

---

## Rule 1 — Zero `useFrame` (deterministic frame-pure)

Inside `<ThreeCanvas>` and everywhere else: **never** use `useFrame`,
`requestAnimationFrame`, `Date.now()`, `performance.now()`, or un-seeded
`Math.random()`. Remotion renders frames in **parallel workers**; anything driven
by a wall-clock or evolving state desyncs/flickers.

Drive everything from Remotion:

```tsx
import {useCurrentFrame, useVideoConfig, interpolate, spring} from 'remotion';

const frame = useCurrentFrame();
const {fps, durationInFrames} = useVideoConfig();
const x = interpolate(frame, [0, durationInFrames - 1], [0, 400], {
  extrapolateLeft: 'clamp', extrapolateRight: 'clamp',
});
const pop = spring({frame, fps, config: {damping: 12, mass: 0.6}});
```

Seeded randomness only:

```ts
export const mulberry32 = (seed: number) => () => {
  seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
```

Skinned/animated assets use **absolute time**, never a delta:
`mixer.setTime(frame / fps)` (three.js / VRM). Iki: `setParameter(...)` then
`renderFrame()`.

---

## Rule 2 — 2.5D Diorama Layering, Zero Z-Fighting & Non-Destructive VFX

The world is a **stack of 2D planes placed in 3D space** ("diorama"). Parallax
comes for free from camera movement.

**No two 2D meshes/planes may share the same Z.**

- minimum **`0.05`** Z-offset between any two coplanar surfaces;
- transparent materials **must** set `depthWrite={false}` (and usually
  `toneMapped={false}`);
- if two meshes must truly coexist, offset by `z + 0.05` and/or set `renderOrder`.

Fixed diorama Z-zones (use these exact values):

| Layer      | `z`     |
| ---------- | ------- |
| Sky / Moon | `-20`   |
| FarBG      | `-12`   |
| MidBG      | `-5`    |
| **Character / Stage** | `0` |
| Foreground | `+2.5`  |

Diorama example (mountains & ground on their own planes):

```tsx
<mesh position={[0, 0, -14]}>…Pahad 1…</mesh>     {/* far mountain */}
<mesh position={[0, 0, -11.5]}>…Pahad 2…</mesh>   {/* nearer mountain */}
<mesh position={[0, 0, -6]}>…Maidan (ground)…</mesh> {/* stage floor */}
<Group z={0}>…character…</Group>
```

### Ground Anchor Rule (no sliding objects)

Any object **standing on a surface** (tree, rock, house, prop) MUST live in the
**same Z-zone as that surface**, separated by exactly `+0.05` (never `+0`
coplanar, never a far-off zone). Otherwise a camera dolly reveals it sliding off
the ground. Anchor each object by its contact point and its own small Z step:

```tsx
const GroundProp: React.FC<{x: number; h: number; idx: number}> = ({x, h, idx}) => (
  // maidan is at z = -6, so props sit at -6 + 0.05 * (idx + 1)
  <group position={[x, -6 + h / 2, MAIDAN_Z + 0.05 * (idx + 1)]}>
    <mesh><planeGeometry args={[h * 0.5, h]} /><meshBasicMaterial color="#16321f" /></mesh>
  </group>
);
```

### Non-Destructive VFX Rule

To add a **Divine Glow / Aura / Rim-Light** to a character, **never touch the
character mesh**. Add a **separate additive glow plane directly behind** it at
`charZ - 0.05` (and/or a second one in front at `charZ + 0.05` for a rim halo):

```tsx
const AuraGlow: React.FC<{color: string; r: number}> = ({color, r}) => (
  <mesh position={[0, 0, charZ - 0.05]} renderOrder={-1}>
    <circleGeometry args={[r, 48]} />
    <meshBasicMaterial
      color={color}
      transparent
      opacity={0.55}
      blending={THREE.AdditiveBlending}
      depthWrite={false}
      toneMapped={false}
    />
  </mesh>
);
```

VFX planes are additive, `depthWrite={false}`, and offset ±`0.05` from the body,
so the character art stays untouched and swappable (Rule 5 styles/).


---

## Rule 3 — Exact Pivot Rigging: 3-Joint Hierarchical FK Pin Chains

**MANDATORY:** every limb is a **3-joint nested `<group>` pin chain**. Each joint
is a `<group>` sitting exactly on the joint point; each mesh is offset by half
its length so the joint edge (not the mesh center) is the pivot. Joint child
groups sit at `z = 0.05` (Rule 2 Z-gap).

**Arm chain (shoulder → elbow → wrist → hand):**

```tsx
<group position={[shoulderX, shoulderY, z]} rotation={[0, 0, shoulderAngle]}>
  <mesh position={[0, -upperLen / 2, 0]}>{/* upper arm */}</mesh>
  <group position={[0, -upperLen, 0.05]} rotation={[0, 0, elbowAngle]}>
    <mesh position={[0, -foreLen / 2, 0]}>{/* forearm */}</mesh>
    <group position={[0, -foreLen, 0.05]} rotation={[0, 0, wristAngle]}>
      <mesh position={[0, -handLen / 2, 0]}>{/* hand */}</mesh>
    </group>
  </group>
</group>
```

**Leg chain (hip → knee → ankle → foot):**

```tsx
<group position={[hipX, hipY, z]} rotation={[0, 0, hipAngle]}>
  <mesh position={[0, -thighLen / 2, 0]}>{/* thigh */}</mesh>
  <group position={[0, -thighLen, 0.05]} rotation={[0, 0, kneeAngle]}>
    <mesh position={[0, -shinLen / 2, 0]}>{/* shin */}</mesh>
    <group position={[0, -shinLen, 0.05]} rotation={[0, 0, ankleAngle]}>
      <mesh position={[footLen / 3, -footHeight / 2, 0]}>{/* foot, heel→toe */}</mesh>
    </group>
  </group>
</group>
```

Body part list (nested, each with its own pivot): `torso → head`, and the two
chains above. Rules:

- **6 pins per side pair, 12 pins total:** shoulder, elbow, wrist ×2 + hip,
  knee, ankle ×2. Every one must rotate **independently**.
- Each joint child group is at **`z = 0.05`** relative to its parent (zero
  Z-fighting; torso/limb planes ordered so nothing is coplanar).
- **Mirror the local rotation by side:** for the right-side limb negate the
  local joint angle that would otherwise cross the body
  (`side === -1 ? angle : -angle`). Without this one knee/elbow bends inward.
- **Debug pins (optional `showPins`):** at each joint origin draw a dot at
  `[0, 0, 0.05]` (yellow ring + red core) to visually confirm the limb rotates
  about the pin — not the mesh center.
- Foot is placed `[footLen/3, -footHeight/2, 0]` so it extends heel→toe from the
  ankle, keeping the sole readable while the ankle rotates.

This guarantees **no gaps, no detach, and every joint locked to its pin.**

---

## Rule 4 — Deterministic Matter.js & 2-Bone IK (`src/library/physics/`)

Multi-joint pendulums / chains / ropes use `matter-js` with **`frictionAir:
0.002`** and an **initial displacement ≥ `35°`** so the swing reads clearly.

**CRITICAL:** never step matter live during render (frames render in parallel).
**Bake once → sample by frame.** The fixed-timestep step lives inside the bake
loop:

```ts
import Matter from 'matter-js';

export function bakePendulum(opts: {
  frames: number; fps: number; seg?: number; links?: number;
  startAngleDeg?: number; frictionAir?: number;
}) {
  const {frames, fps, seg = 1.25, links = 3, startAngleDeg = 40, frictionAir = 0.002} = opts;
  const engine = Matter.Engine.create();
  engine.gravity.y = 1;
  const th = (startAngleDeg * Math.PI) / 180;
  const bodies = Array.from({length: links}, (_, i) => {
    const d = (i + 1) * seg;                                  // chain laid out at angle th
    return Matter.Bodies.circle(Math.sin(th) * d, Math.cos(th) * d, 0.16, {frictionAir, density: 0.004});
  });
  Matter.Composite.add(engine.world, bodies);
  const cons = [Matter.Constraint.create({pointA: {x: 0, y: 0}, bodyB: bodies[0], length: seg, stiffness: 1})];
  for (let i = 1; i < links; i++) {
    cons.push(Matter.Constraint.create({bodyA: bodies[i - 1], bodyB: bodies[i], length: seg, stiffness: 1}));
  }
  Matter.Composite.add(engine.world, cons);
  const traj: number[][] = [];
  for (let f = 0; f < frames; f++) {
    Matter.Engine.update(engine, 1000 / fps);                 // fixed timestep, frame loop
    traj.push(bodies.flatMap((b) => [b.position.x, b.position.y]));
  }
  return {traj, seg};                                         // matter space (y = down)
}
// module scope — runs once per render worker, identical result:
const PENDULUM = bakePendulum({frames: 150, fps: 30});
// in the scene component — pure lookup, zero engine at render time:
const p = PENDULUM.traj[Math.min(frame, PENDULUM.traj.length - 1)];
```

`Matter.Constraint` is the "pin". For ragdolls, pin joints with constraints,
bake, then animate. Draw by flipping y: `threeY = anchorY - matterY`.

**Two-bone IK** (hand/grab target — the "pull the end, elbow bends" case):

```ts
export function solveTwoBoneIK(
  root: {x: number; y: number}, target: {x: number; y: number},
  len1: number, len2: number, bend: 1 | -1 = 1,
): {rootAngle: number; jointAngle: number} {
  const dx = target.x - root.x, dy = target.y - root.y;
  let dist = Math.hypot(dx, dy);
  dist = Math.min(dist, len1 + len2 - 1e-3);
  dist = Math.max(dist, Math.abs(len1 - len2) + 1e-3);
  const base = Math.atan2(dy, dx);
  const a = Math.acos(Math.min(1, Math.max(-1, (len1 * len1 + dist * dist - len2 * len2) / (2 * len1 * dist))));
  const b = Math.acos(Math.min(1, Math.max(-1, (len1 * len1 + len2 * len2 - dist * dist) / (2 * len1 * len2))));
  return {rootAngle: base + bend * a, jointAngle: bend * (Math.PI - b)};
}
```

(For chains longer than 2 bones use FABRIK — pure math, deterministic.)

---

## Rule 5 — Reusable Library Structure (`src/library/`)

| Folder | Contents | Standard props |
| --- | --- | --- |
| `characters/` | rigged characters (**skeleton/rig only**) | `{position, scale, action, expression, facing, heldItem}` |
| `styles/` | **visual skins / art-styles** applied on top of a rig | `{skin, palette, outline?}` |
| `backgrounds/` | multi-layer Z-depth dioramas | `{timeOfDay?, variant?, z?}` |
| `models/` | `.glb`/`.gltf`/`.obj` wrappers via `staticFile()` | same as `characters` |
| `camera/` | `<CameraRig mode? preset? enableCollisionGuard?>` | `{mode, preset, zoom, lookY, panX, orbit}` |
| `physics/` | Matter bake + two-bone IK + FABRIK | pure functions |

**Rigging vs styling are separate.** `characters/` owns the pin skeleton and
animation (Rule 3); `styles/` owns palettes, outlines and skin art. A skin
never changes joint positions; a rig never hardcodes colors — it reads them from
the active style, so the same skeleton can wear many looks.

Rules:

- A character/background is written **once** into the library, then imported.
  **Never** redraw art or re-rig inline inside a scene.
- 3D models load via `staticFile('models/x.glb')`; skinned models animate with
  `mixer.setTime(frame / fps)` (Rule 1).
- Keep the **same prop contract** for 2D and 3D characters so scenes swap them
  with no scene edits.
- "Make it pro" = upgrade the **same file** (`action` → `expression` →
  `heldItem`), never a rewrite.

---

## Rule 6 — Stage-First, Camera-Last: 3-Phase Production Pipeline

**Never fake character motion to fit the camera.** The character lives and acts
inside its own 3D world; the camera only **records** it ("Watcher POV").

### Phase 1 — Diorama & Cast
Build the environment diorama (Rule 2) and the characters/props (Rule 3) in
neutral framing. No camera code yet.

### Phase 2 — Animate the Story on the Timeline
Animate the **full story and every action** using `<Sequence>`s, in world
coordinates. Verify with a **static wide-angle camera** that the acting reads
correctly in 3D space before recording.

### Phase 3 — Record (Camera Last)
Only after the stage is complete and locked, add `<CameraRig>` to record it.
Every scene file MUST be written in **two separate parts**:

1. **Part 1 — `<WorldStage />` (zero camera code).** Contains only the diorama,
   props, VFX glow and all timeline animation. No camera, no `useThree`.
2. **Part 2 — `<CameraDirector />` (recording pass).** A separate component
   placed **after** `<WorldStage />`, whose only job is
   `<CameraRig mode="2.5d" enableCollisionGuard />` — smooth Bezier recording of
   the acting from a natural Watcher POV.

```tsx
// src/scenes/MyScene.tsx — strictly two parts
const WorldStage: React.FC = () => (
  <>
    <NightCityBg />
    <AuraGlow color="#66ccff" r={1.1} />      {/* non-destructive, Rule 2 */}
    <Sequence from={0}><BaseHero action="walk" /></Sequence>
    <Sequence from={75}><BaseHero action="wave" /></Sequence>
  </>
);

const CameraDirector: React.FC = () => (
  <CameraRig mode="2.5d" preset="dramaticZoom" enableCollisionGuard />
);

export const MyScene: React.FC = () => {
  const {width, height} = useVideoConfig();
  return (
    <ThreeCanvas width={width} height={height}>
      <WorldStage />
      <CameraDirector />
    </ThreeCanvas>
  );
};
```

### CameraRig contract

```ts
export type CameraMode = '2.5d' | '3d';
export type CameraPreset =
  | 'dramaticZoom' | 'pan' | 'crane' | 'dollyZoom'
  | 'orbit3D' | 'handheldFloat' | 'impactShake';

interface CameraRigProps {
  mode?: CameraMode;                 // default '2.5d'
  preset?: CameraPreset;
  zoom?: [number, number, number];   // camera Z keyframes (dolly)
  lookY?: [number, number, number];  // crane / tilt-shift
  panX?: [number, number, number];   // lateral slide
  orbit?: [number, number];          // yaw start→end (3d only)
  enableCollisionGuard?: boolean;    // default false
  clearance?: number;                // default 0.8
}
```

**Smooth curves (mandatory):** every zoom / dolly / slide uses an eased curve —
`Easing.bezier(0.25, 0.1, 0.25, 1)` via `interpolate({easing})`. **Never** linear
robotic motion.

**Mode separation:**

- `'2.5d'` — **camera `yaw`/`pitch` strictly locked to `0`** so flat 2D planes
  do not read as cardboard. Only `X` (pan), `Y` (crane/tilt-shift) and `Z`
  (dolly zoom) move.
- `'3d'` — full orbit + camera rotation allowed.

**Camera Collision Guard** (`enableCollisionGuard`): every environment
mesh/wall/mountain registers a `THREE.Box3` (via `<Collider name box />`). Each
frame, if the camera sits inside any box **expanded by `clearance` (0.8)**, it is
clamped to the nearest safe face and a warning prints the frame + colliding
object name:

```
[CameraGuard] frame 42: camera clipped into "Pahad2" → clamped to safe boundary
```

Also raycast `camera.position → lookAt`; any box hit along the ray warns too.
Fix the path **before** rendering.

**Gotcha:** `<ThreeCanvas>` uses react-three-fiber, whose default camera is
`fov = 75`. Always pin `camera.fov = 50` or the scene won't fill the frame.

---

## New-video recipe (3-phase)

1. **Phase 1** — build the diorama + cast (backgrounds, characters, styles) in world coordinates.
2. **Phase 2** — write `<WorldStage />`: animate the full story with `<Sequence>`s; verify on a static wide camera.
3. **Phase 3** — add `<CameraDirector />` (`<CameraRig mode="2.5d" enableCollisionGuard />`) last.
4. Add TTS audio, read line durations, then time the motions.
5. Register a `<Composition>` in `Root.tsx`.
6. Fix any `[CameraGuard]` warnings, then `npx remotion render src/index.ts <Comp> out/<name>.mp4`.

## Pre-flight checklist

- [ ] No `useFrame`, `rAF`, `Date.now`, un-seeded `Math.random`.
- [ ] No two planes share a Z; every overlap ≥ `0.05`; transparent mats use `depthWrite={false}`.
- [ ] Grounded props share their surface's Z-zone (`+0.05`), never a far zone.
- [ ] VFX (glow/aura/rim) is a **separate** additive plane at `charZ ± 0.05`; the character mesh is untouched.
- [ ] Limbs pivot on a `<group>` at the joint; mesh offset `[0, -length/2, 0]`; joint child `z = 0.05`.
- [ ] Matter.js **baked** (`frictionAir 0.0005`, `damping: 0`), sampled by frame; IK is pure math.
- [ ] Scene split into `<WorldStage />` (no camera code) + `<CameraDirector />`; character motion never faked for the camera.
- [ ] Camera pinned (`fov = 50`), smooth `Easing.bezier` curves, `2.5d` locks yaw/pitch to 0, collision guard on.
- [ ] New character/style/background/model saved into `src/library/`, not inlined.
