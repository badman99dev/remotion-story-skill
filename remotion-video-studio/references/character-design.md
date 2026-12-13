# Rule 3 — Designing and rigging a character (from the brief, not from a template)

> A premade SVG character fits the brief? Use it (see SKILL.md → Premade SVG characters) and follow its `AGENT.md`.
> New to joints, pivots or holding items? Read `joints-and-holding.md` first.

The engine gives you the mechanics (`solveBoneChain`, IK, child locks). **It does
not give you a character.** Each character is designed for the story, then
rigged with the pattern below. If `src/library/characters/` already has a
character that fits the brief, reuse it. If you need a *new* one, design it —
do not clone, recolor or re-proportion an existing one, and never copy another
character's geometry. Two characters in the same video must differ in
**silhouette** (proportions, head shape, hair/clothing shapes), not just color.

## 1. Write the spec first (`src/library/characters/<Name>/spec.ts`)
One source of truth every other number derives from:

```ts
export const SPEC = {
  name: '<Name>',
  heightUnits: <total height in world units>,
  headRatio: <head height as fraction of body, e.g. 1/5 stylized … 1/7 realistic>,
  limbs: {upperArm, foreArm, hand, thigh, shin, foot, footHeight},   // derive from heightUnits
  palette: {…4–6 colors from the brief…},
  signature: '<one visual hook: hair shape, scarf, hat, scar…>',
  personality: '<how they carry themselves: heavy/light, slow/quick>',
};
```
Personality drives motion (a heavy character has a slower, lower walk; an
anxious one has quick small gestures). Don't reuse another character's numbers.

## 2. Parts table (before any JSX)
List every part: name · parent · pivot point (where it rotates) · length ·
draw order (Z step of 0.05 per layer). Typical set: pelvis → torso → head;
shoulder → elbow → wrist(hand) ×2; hip → knee → ankle(foot) ×2; plus hair/cloth
pieces if they move. Draw order is explicit so nothing is coplanar.

## 3. Art quality bar
- **Don't build the body out of default boxes/circles/capsules** — that looks like
  a debug rig. Make each part a real shape: authored SVG/PNG parts (transparent
  background, one image per part, pivot expressed as a fraction of the image), or
  `THREE.Shape`/`ExtrudeGeometry`-free flat shapes with proper contours (tapered
  limbs, shaped hands and shoes, a head with a face).
- If the user gave or generated reference art, slice it into parts at the joints
  (overlap slightly at joints so bends don't open gaps).
- Faces: eyes, brows and mouth are separate swappable layers so `expression` and
  talking can change them without touching the head.
- Check the **static T/A-pose still first**, at the real framing size. If it
  doesn't look like a designed character at that size, fix the art before rigging.

## 4. Rig pattern — pivot on the joint, mesh offset by half length
Each joint is a `<group>` located on the joint; give limbs rounded joint caps (`1.25×` radius) and tuck the child elbow/knee pivot slightly inside (`-(length - 0.045)`, `z + 0.05`) so bending never opens a gap:

```tsx
<group position={[shoulderX, shoulderY, z]} rotation={[0, 0, shoulderAngle]}>
  <Part position={[0, -upperLen / 2, 0]} />                    {/* mesh centered half a bone below the pivot */}
  <group position={[0, -upperLen, 0.05]} rotation={[0, 0, elbowAngle]}>
    <Part position={[0, -foreLen / 2, 0]} />
    <group position={[0, -foreLen, 0.05]} rotation={[0, 0, wristAngle]}>
      <Part position={[0, -handLen / 2, 0]} />
    </group>
  </group>
</group>
```
Apply the same pattern to legs (foot offset forward so it extends heel→toe from
the ankle) and to any moving accessory. **Why:** if the mesh is centered on the
joint, the limb rotates about its middle and detaches.

- 12 independent pins (shoulder/elbow/wrist/hip/knee/ankle × 2). Each rotates alone.
- Mirror by side: for the far-side limb negate the angle that would cross the body
  (`side === -1 ? angle : -angle`) or one knee/elbow bends inward.
- Optional `showPins` debug prop draws a dot at each joint origin so you can see
  the limb rotate about the pin. Default **false**; never on in a final render.

## 5. Child locks via `solveBoneChain`
Every child's range comes from its parent's lock (see `physics-ik.md`). Typical
starting ranges: elbow `[0°,145°]`, knee `[-140°,0°]`, ankle `worldStabilize` on
the knee. Tune them to the character's design; the point is that **no animation
can push a joint into an impossible pose** and any attempt is reported.

## 6. Actions are pure functions of `(frame, fps)` → joint angles
Write each clip as `pose = clip(frame, fps, SPEC)` returning angles/offsets.
Minimum clips: `idle` (breathing + tiny weight shift — a still character looks
dead), `walk`, `talk` (jaw/body emphasis, driven by line timing), and the story's
specific actions. Scale amplitudes/speeds from `SPEC` (leg length, personality).

**Walk recipe — numbers are starting points to tune, not constants:**
- Phase `ph = 2π · stepsPerSecond · frame/fps`; stride speed must match ground travel or feet skate.
- Pelvis bob lowest at double support, highest mid-stance (`≈ −0.05·(1−|cos ph|)` of a unit-height character, scaled) + lateral weight shift toward the stance leg.
- Ankle: `worldStabilize` through ground contact, with heel-strike → flat → toe-off roll (`≈ +10° → 0° → −20°`), so the shoe stays flat and never slides.
- Opposite arm/leg counter-swing, elbow trailing.
- Hip swings the thigh ~±25°, knee flexes up to ~60° in swing — inside the lock ranges.
**Never swing limbs like ropes.**

## 7. Component contract (so scenes can swap characters freely)
```ts
interface CharacterProps {
  position?: [number, number, number]; scale?: number; facing?: 1 | -1;
  action?: string;                    // clip name from this character's clip list
  expression?: string;
  heldItem?: string | null;
  ikTarget?: [number, number];  ikAllowStretch?: boolean;     // right hand, character space
  ikTargetL?: [number, number]; ikAllowStretchL?: boolean;    // left hand
  castShadow?: boolean;                // sets castShadow + shadowSide=DoubleSide on casters
  showPins?: boolean;                  // debug only, default false
}
export const handWorld = (frame, placement, opts) => [x, y, z];   // world point of a hand/grip (see joints-and-holding.md §4)
// IK targets: use worldToChar(placement, worldPoint) from the engine
```
Colors come from `SPEC.palette` / the active style, never hardcoded inside the rig.
Export the clip list so scenes can't request an action that doesn't exist.

## 8. Assemble → Screenshot → Fix Loop (Mandatory Before Using in Any Scene)
Never assume an assembled character looks right from code alone:
1. **Interactive HTML Preview (optional fast check):** Present an interactive HTML character verifier using the exact `SPEC`, joint overlap, and `solveBoneChain` pose math so proportions, `facing = -1`, and joint pins can be inspected live.
2. **Render Screenshots of Every Pose & Hard Movement:** Run `scripts/stills.sh` (or `npx remotion still`) on the assembled character alone at:
   - Bind / `idle` pose (frames 0 and ~15)
   - `walk` extremes (heel-strike, mid-stance, toe-off)
   - **Difficult / extreme poses & movements** (high `wave`, max elbow bend, deep knee bend, `facing = -1` mirror, and any story-specific hard action or two-hand hold).
3. **Inspect Every Screenshot:** Verify that every part is arranged cleanly, feet stay flat in stance, silhouettes read well, and **zero gaps** appear at elbows, knees, shoulders, or hips.
4. **Fix & Re-verify Loop:** If anything looks off, detached, or gapped in any screenshot, fix the art, joint overlap, or pose angles and **re-take screenshots until every pose looks clean**. Only then save/use the character in `src/library/characters/<Name>/`.

## 9. Billboarding 2D Characters (Prevent Cardboard Look)
When a 2.5D character is used in a scene where the camera orbits, rotates, or moves strongly off-axis:
- Wrap the character in `<Billboard mode="cylindrical">` (`import {Billboard} from '../../engine'`) or expose an optional `billboard?: boolean` prop on the character component.
- Cylindrical billboarding rotates only on the **Y-axis** so the character stays planted upright on the floor while facing the camera—never turning paper-thin like a cardboard cutout.
- Keep `facing={1 | -1}` on the inner `<group>` inside `<Billboard>` so left/right flipping still works relative to the camera.
- For flat 2.5D shots where the camera stays straight-on (no orbit), billboarding is optional and can be omitted.

## 10. Full 3D Characters (3D Toon, Rigged `.glb`, `@pixiv/three-vrm`)
When building full 3D characters instead of 2.5D cutout planes, follow `references/3d-characters.md` for:
- **Procedural 3D Toon + Ink Outline + Rubber-Hose** (`MeshToonMaterial`, `BackSide` outlines, animated `TubeGeometry` arms/hands, and rounded cartoon boots).
- **Rigged `.glb` / `.gltf` Packs** (`SkeletonUtils.clone`, frame-pure `THREE.AnimationMixer.setTime()`, material outfit recoloring, and bone-attached props).
- **`@pixiv/three-vrm` Avatars** (`VRMUtils.rotateVRM0`, normalized bone signs, and `VRMExpressionManager`).

## 11. 2.5D Glossy Painted Cutout Style (`clearcoat` + Rim-Shine)
For vibrant Shorts-style 2D characters standing in a 3D world:
- Draw high-res `CanvasTexture` parts with a **thick `#0f172a` ink outline**, **radial/cylindrical shading** (warm top-left key highlight + deep bottom-right shadow crescent), and **crisp white glossy edge rim-shine streaks** inside the outline.
- Use `meshPhysicalMaterial` (`clearcoat={0.85–1.0}`, `clearcoatRoughness={0.12}`, `roughness={0.28–0.32}`) with `RoomEnvironment` (`scene.environmentIntensity = 0.45`, keeping `envMapIntensity={0}` on matte floors/walls) inside `<Billboard mode="cylindrical">` so characters catch real sunlight shine without looking flat or paper-thin.

## 12. Never Leave Characters Static (Mandatory Breathing & Eye Blinking)
Whether **2D** or **3D**, never freeze a character completely motionless during idle, listening, or reaction beats:
- **Normal Breathing:** Apply a gentle, continuous `frame`-pure chest/body rise or scale:
  ```ts
  const breath = Math.sin(frame * 0.08 + seedOffset) * 0.018; // vertical bob or torso scaleY = 1 + breath
  ```
- **Periodic Eye Blinking:** Blink naturally every ~90–110 frames (3–4 frames closed, staggered per character so everyone doesn't blink in unison):
  ```ts
  const blinkCycle = (frame + seedOffset * 17) % 95;
  const eyeScaleY = blinkCycle >= 90 && blinkCycle <= 93 ? 0.12 : 1;
  ```

---

## Unique Face Shapes & Hairstyles Across Cast (Never Copy-Paste Faces)
- **Varied Face Silhouettes:** Never give multiple characters the exact same face shape. Deliberately vary silhouettes across the cast: **oval/egg-shaped (`andakar`)**, **slightly chubby/round cheeks**, **fuller/puffed lower cheeks**, **square jaw**, or **pear-shaped**.
- **Distinct Hairstyles:** Give every character a unique, recognizable hairstyle (varied partings, curls, pointed locks, length, buns, or headwear) so characters are instantly distinguishable even in silhouette.
