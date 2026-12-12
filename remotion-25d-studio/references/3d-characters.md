# Full 3D Characters & Animation Pipelines

> Numbers and shapes below come from sample characters. Treat them as patterns:
> design each character from the brief and derive the values, don't paste them.

Use this guide when the brief calls for **full 3D characters** (not flat 2.5D cutout planes). All 3D character pipelines still follow the core rules: **frame-pure** (`useCurrentFrame()`), **no empty backgrounds**, **Stage first → CameraDirector last**, and **Screenshot → Inspect → Fix** before final render.

## 1. Pick the Right 3D Character Pipeline

| Pipeline | Best For | Pros | Watch-Outs |
| --- | --- | --- | --- |
| **A. Procedural 3D Toon + Ink Outline** (`MeshToonMaterial` + `BackSide` + `TubeGeometry`) | YouTube Shorts, explainers, mascots, rubber-hose storytellers | Zero external files, 100% deterministic, instant outfit/prop/expression control | Never use `boxGeometry` for shoes; avoid `receiveShadow` on white toon head spheres |
| **B. Rigged `.glb` / `.gltf` Packs** (`AnimationMixer` + `SkeletonUtils.clone`) | Low-poly/stylized/realistic humans with built-in clips (`Idle`, `Walk`, `Run`, `Clap`) | Rich motion out of the box; recolorable materials (`Shirt`, `Pants`, `Hair`); bone-attached props | No spaces in `public/models/` filenames; use `--bundle-cache=false` after adding assets |
| **C. `@pixiv/three-vrm`** (`.vrm` avatars) | Anime/VTuber/expressive humanoids | Standardized `VRMHumanoid` bones, `VRMExpressionManager` (`happy`, `aa`, `blink`), spring bones | Call `VRMUtils.rotateVRM0(vrm)` so VRM 0.x faces `+Z`; keep `happy <= 0.25` to avoid squinting shut |
| **D. Glossy Plastic Mannequin** (`meshPhysicalMaterial` clearcoat + `RoomEnvironment` reflections) | Toy/mannequin-look Shorts characters: simple shapes, shiny plastic, joint balls | Zero external files, deterministic, very quick to build and recolor per story | Reflections can white-wash the scene; keep them on shiny parts only (see `final-polish.md` §4) |

---

## 2. Pipeline A — Procedural 3D Toon + Ink Outline + Rubber-Hose

### 3-Band Cel-Shading (`DataTexture`)
```ts
export function createToonGradientMap(): THREE.DataTexture {
  const data = new Uint8Array([95, 95, 95, 255, 195, 195, 195, 255, 255, 255, 255, 255]);
  const tex = new THREE.DataTexture(data, 3, 1, THREE.RGBAFormat);
  tex.minFilter = THREE.NearestFilter;
  tex.magFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  tex.needsUpdate = true;
  return tex;
}
```

### Inverted-Hull Ink Outline
Duplicate key meshes with `side={THREE.BackSide}` and `meshBasicMaterial` in `#0f172a` scaled `1.045–1.15`:
```tsx
<mesh castShadow>
  <sphereGeometry args={[0.62, 32, 28]} />
  <meshToonMaterial color="#f8fafc" gradientMap={gradMap} />
</mesh>
<mesh scale={1.045}>
  <sphereGeometry args={[0.62, 32, 28]} />
  <meshBasicMaterial color="#0f172a" side={THREE.BackSide} />
</mesh>
```
- **Self-Shadow Acne Fix:** Do **not** set `receiveShadow` on smooth white/light `MeshToonMaterial` head spheres—it causes chin/neck banding. Keep `castShadow` on the head/body and `receiveShadow` on the ground.

### Face Alignment & Expressions
- **Eyebrows:** `CapsuleGeometry` is vertical by default—rotate `Math.PI / 2` on Z (`rotation={[0, 0, Math.PI / 2 + tilt]}`) so brows sit horizontally above the eyes.
- **Mustache:** Pair two arched `capsuleGeometry` halves rotated on Z (`±0.38`) with `BackSide` ink outlines.
- **Camera-Facing Head:** If the torso is angled (`rotationY={0.22}`), counter-yaw the head group (`rotation={[headNod, -0.2, 0]}`) so the character looks at the camera.

### 3D Lip-Sync & Talking Mouth (WAV Amplitude → `mouthOpen`)
- **Per-Frame RMS Envelope:** Extract normalized `0..1` per-frame speech amplitudes from the WAV audio (`sqrt(mean(sample^2)) / 32768 * 4.5`, clamped to `1.0`) into JSON so lip-sync is 100% frame-pure across Remotion workers.
- **Surface Z-Offset Math (No Buried Mouth):** On a head sphere of radius `R` (e.g. `0.62`), place the mouth at `z > sqrt(R^2 - y^2)` (e.g. `y = -0.24`, `z = 0.60`) so it sits cleanly on the face surface and never clips inside the head.
- **Mouth Rig + Mustache/Jaw Bounce:** Render the mouth when `mouthOpen > 0.04` using a dark oval cavity (`scale.y = 0.22 + mouthOpen * 0.85`), white upper teeth, and pink tongue, and lift any mustache slightly (`+ mouthOpen * 0.022`)—or drive hinged jaw rotation (`0.08 + mouthOpen * 0.28`) on creatures like `Dino3D`.

### Animated Rubber-Hose Limbs (`CatmullRomCurve3` + `TubeGeometry`)
Recompute `TubeGeometry` deterministically from `frame` (`useMemo(..., [frame])`) for waving, explaining gestures, and prop-pushing hands:
```tsx
const handLPos: [number, number, number] = [
  -0.66 - gestureLift * 0.18 + gestureWave * 0.06,
  0.98 + gestureLift * 0.62 + Math.cos(frame * 0.2) * 0.05,
  0.16 + gestureLift * 0.14,
];
const leftArmGeo = useMemo(() => {
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.46, 1.48, 0),
    new THREE.Vector3(...elbowLPos),
    new THREE.Vector3(...handLPos),
  ]);
  return new THREE.TubeGeometry(curve, 18, 0.055, 10, false);
}, [frame]);
```
- Add a thumb sphere on the yellow cartoon glove (`sphereGeometry`) and offset prop-holding hands slightly forward in `Z` (`~0.28–0.30`) so the glove sits cleanly in front of the prop rim without clipping.

### Rounded Cartoon Boots (Never `boxGeometry`!)
Build shoes from a `cylinderGeometry` ankle shaft + squashed `sphereGeometry` bulbous toe/foot dome (`scale={[0.96, 0.76, 1.58]}`) + rounded dark sole (`scale={[1.0, 0.25, 1.64]}`) with `BackSide` ink outlines. Tilt slightly with `Math.sin(frame * 0.16) * 0.14` during walk cycles.

---

## 3. Pipeline B — Rigged `.glb` Characters (`THREE.AnimationMixer`)

1. **Filename & Cache Hygiene:** Never put spaces in `public/models/` filenames (e.g., rename `Man in Suit.glb` → `man_in_suit.glb`) because `%20` URLs can 404 on Remotion's static server. Always pass `--bundle-cache=false` on the first render after adding new files to `public/`.
2. **Safe Cloning:** When spawning multiple instances of a rigged `.glb`, use `SkeletonUtils.clone(gltf.scene)` from `three/examples/jsm/utils/SkeletonUtils.js` (standard `.clone()` breaks `SkinnedMesh` bone bindings).
3. **Frame-Pure `AnimationMixer`:** Never advance the mixer inside `useFrame` with a wall-clock delta. Bind `mixer.clipAction(clip).play()` once, then inside `useLayoutEffect` / `useMemo` keyed on `frame`:
   ```ts
   const timeSec = (frame / fps) % clip.duration;
   mixer.setTime(timeSec);
   ```
4. **Outfit & Prop Customization:**
   - **Color/Texture Swaps:** Traverse `SkinnedMesh` materials (`Shirt`, `Pants`, `Skin`, `Hair`, `TieTexture`), clone the material before mutating `.color`, and swap palettes per scene.
   - **Bone-Attached Props:** Find named bones (`scene.getObjectByName('Head')`, `'Palm.R'`) to attach hats, glasses, or handheld tools; full 3D outfit geometry swaps require swapping `.glb` files or editing the `.blend` source.

---

## 4. Pipeline C — `@pixiv/three-vrm` Humanoid Avatars

1. **Load & Orient:** Register `VRMLoaderPlugin` on `GLTFLoader` (`@pixiv/three-vrm`), wrap loading in `delayRender()` / `continueRender()`, and call `VRMUtils.rotateVRM0(vrm)` so VRM 0.x models face `+Z` toward the camera.
2. **Normalized Bone Signs:** In `vrm.humanoid.getNormalizedBoneNode(...)`:
   - `leftUpperArm.rotation.z`: negative (`~ -1.15`) lowers the arm down to the side.
   - `rightUpperArm.rotation.z`: `~ -0.2` with `rightLowerArm.rotation.z ~ -1.25` raises the forearm upward to wave.
3. **Expressions & Lip-Sync:** Drive `vrm.expressionManager.setValue('aa' | 'ih' | 'ou' | 'blink' | 'happy', val)` from `frame`. Keep `happy <= 0.25` if you want the eyes open (values `> 0.5` squint eyes shut on standard VRM rigs). Call `vrm.update(1 / fps)` after setting poses/expressions.

---

## 5. Verification & Headless Render Notes

- Always render at least 2 key stills (`npx remotion still src/index.ts <CompId> out.png --frame=25` and `--frame=65`) and inspect them to verify hand movement, boot shape, face alignment, and zero clipping before rendering the final `.mp4`.
- If `--gl=angle` or `--gl=swiftshader` fails to create a WebGL2 context in headless environments, omit `--gl` and let Remotion use its default headless Chromium backend.

---

## 6. 3D Creature & Organic Sculpting (Dog, Dino, Quadrupeds & Bipeds)

Never build animals out of a single plain sphere + straight cylinders. Use layered anatomical sculpting:

1. **Tapered Silhouette:**
   - **Quadrupeds (Dog/Wolf/Cat):** Use a broader chest sphere (`z: +0.22`) + narrower hip sphere (`z: -0.20`) + cream chest ruff so the torso tapers naturally.
   - **Biped Creatures (Dino/Dragon):** Tilt the pear-shaped torso forward (`rotation.x = 0.32`), add an offset belly plate (`z >= 0.25` to prevent z-fighting), dorsal spikes, and a multi-segment tapered tail (`6` spheres with decreasing radius `0.34 * (1 - t * 0.76)`).
2. **Layered Head Anatomy:**
   - Combine cranium + protruding snout/muzzle + nostrils + catchlight eyes + flush eyebrow dots/brow-ridges + pink tongue + fangs/collar tag.
   - For roaring/talking creatures (Dino), parent the lower jaw + tongue inside a hinged `<group>` (`rotation.x = jawOpen`).
3. **Articulated Gait & Paws:**
   - **Quadruped Trot:** Pair diagonal legs (`FL + BR` vs `FR + BL`) with `Math.sin(trot) * 0.36`, plus ear bounce and fast tail wag (`Math.sin(frame * 0.42) * 0.45`).
   - **Biped Stride:** Alternating muscular thigh + shin + 3-toed clawed feet (`-rot * 0.7` counter-tilt to keep soles level near the ground).
4. **360° Inspection Before Scene Use:** Render both front (`frame=0`) and 3/4 side (`frame=100`) stills to catch protruding brows, belly z-fighting, or floating paws.

---

## 7. Pipeline D — 3D Glossy Plastic Mannequin

**Look:** simple, clean shapes (rounded cylinder body, round head, tube limbs,
round joint balls) with a shiny plastic finish and soft reflections. The
appearance comes from the **material, environment and lighting**, not from
shape complexity.

### 7.1 Design from the brief
Write the spec first (`character-design.md` §1): height and proportions
(chunky vs slim), a palette of 3–4 colors (uniform, accent, skin, hair/hat), and
one signature element (hat, mustache, badge, bag). Two characters in a video must
differ in silhouette, not only in color. Don't recreate any existing creator's
character; make your own.

### 7.2 Parts (every part is a real, rounded primitive)
- **Head:** slightly squashed sphere; hair or hat as a separate cap/brim piece.
- **Face:** eyes = white sphere + dark pupil + tiny white catchlight; brows and
  mustache from capsules (rotate `Math.PI/2` so they lie horizontal); mouth per
  Pipeline A's lip-sync rig. Seat face parts on the head surface (`z > sqrt(R²−y²)`).
- **Neck:** small dark cylinder plus a ring (`TorusGeometry`) as collar.
- **Torso/pelvis:** rounded cylinder (`LatheGeometry` or capsule); belt and chest
  badge as thin separate pieces slightly proud of the surface.
- **Limbs:** tapered cylinders/capsules; **a sphere at every joint** (about
  `1.15×` the limb radius) so bends never show gaps; hands = squashed spheres + thumb.
- **Shoes:** rounded (ankle cylinder + squashed sphere toe + sole), never boxes.
- **Joint pivots:** nested groups on each ball's center (`joints-and-holding.md`).

### 7.3 Material recipe (starting values: tune on stills)
```tsx
// shiny plastic body/limbs/shoes
<meshPhysicalMaterial color={uniform} roughness={0.18} metalness={0.05}
  clearcoat={1} clearcoatRoughness={0.08} envMapIntensity={1.0} />
// skin: much less shiny, or faces look oily
<meshPhysicalMaterial color={skin} roughness={0.55} clearcoat={0.25} clearcoatRoughness={0.35} envMapIntensity={0.35} />
// dark joint balls / hair: glossy dark plastic
<meshPhysicalMaterial color="#111827" roughness={0.25} clearcoat={0.8} envMapIntensity={0.9} />
```
Create each material once (`useMemo`) and share it between parts.

### 7.4 Reflections (the "plastic" part)
```tsx
import {RoomEnvironment} from 'three/examples/jsm/environments/RoomEnvironment.js';
function GlossyEnvironment({intensity = 0.45}: {intensity?: number}) {
  const {gl, scene} = useThree();
  useMemo(() => {                                   // built once, before frame 0 renders
    const pmrem = new THREE.PMREMGenerator(gl);
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environmentIntensity = intensity;
    pmrem.dispose();
  }, [gl, scene, intensity]);
  return null;
}
```
Put `<GlossyEnvironment />` in `WorldStage`. Then set `envMapIntensity={0}` on
matte surfaces (floor, walls, grass, skin if you want it flat) so only the
shiny parts pick up reflections. Never stack extra main lights on `StageLight`.
If anything washes out, apply `final-polish.md` §4.

### 7.5 Motion and life
Pure functions of `frame` (Rule 1): idle breathing, blinking (staggered), gestures
(`wave`, `explain`, `point`), walk with arm swing and foot roll, head/body
anticipation. Lip-sync from per-frame amplitude (Pipeline A §"3D Lip-Sync").
Hold props via `joints-and-holding.md` (grip point on the hand ball).

### 7.6 Verify
Stills of each character alone from front, 3/4 and side at idle and at the
hardest gesture, plus one mid-orbit still in the real scene. Check: highlights
sit on shoulders/head/shoes (not a flat glare everywhere), skin stays natural,
no joint gaps, nothing white-clipped, environment present on frame 0.
