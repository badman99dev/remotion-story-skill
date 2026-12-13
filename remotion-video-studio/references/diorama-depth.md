# Rule 2 — Diorama depth, zero Z-fighting, non-destructive VFX
(also: how to build a background)

**Why:** the world is flat planes placed in 3D; parallax comes free when the
camera moves. Two planes at the same Z fight for the depth buffer and flicker.

## Hard rules
- No two planes/meshes share a Z. Minimum gap **0.05**.
- Transparent materials: `transparent`, `depthWrite={false}` (and usually `toneMapped={false}` for unlit art).
- If two things must coexist, offset by +0.05 and/or set `renderOrder`.

## Z zones (use these values so every asset composes)

| Layer | z |
| --- | --- |
| Sky / Moon | -20 |
| Far background | -12 |
| Mid background | -5 |
| **Characters / Stage** | **0** |
| Foreground | +2.5 |

Within a zone, separate sub-layers by 0.05 steps (a zone is a *range*, not one plane).

## Ground anchor (no sliding objects)
Anything standing on a surface (tree, rock, house, prop) lives in the **same Z
zone as that surface**, at `surfaceZ + 0.05·(index+1)`. Not coplanar, not in a
far zone — otherwise a camera dolly reveals it sliding off the ground. Anchor
each object by its contact point (bottom edge at the ground's top Y), not its
center.

## Non-destructive VFX
Glow, aura, rim light, outline-flash = **separate additive plane**, never an
edit to the character mesh: behind at `charZ - 0.05` (aura) and/or in front at
`charZ + 0.05` (rim). Additive blending, `depthWrite={false}`. Use
`<AuraGlow>` from the engine. This keeps the character art swappable.

## Building a background (design process, not a copy target)
1. **Read the brief** for place, time of day, mood, what the action needs
   (a flat walkable ground? a wall to stand against? open sky?).
2. **Plan layers** on paper: list each layer, its zone, what it contains, and
   its parallax role (far = barely moves, near = moves most).
3. **Make each layer visually distinct by value/atmosphere**: far layers lighter,
   lower-contrast, cooler; near layers darker, higher-contrast, warmer. This
   depth cue does more than detail does.
4. **Silhouette first.** Each layer should read as a clear skyline/shape before
   adding texture. Prefer authored textures/SVG shapes over stacks of default
   boxes and circles.
5. **Size generously**: layers must cover the frame at the camera's furthest
   pan/dolly, or the edge of the world shows. Far layers need the most width.
6. **Define a stage floor** at `y = floorY` where characters stand; export
   `FLOOR_Y` and `STAGE_Z_RANGE` from the background so scenes position cast by
   constants, not guesses.
7. **Register colliders** for solid environment (`<Collider name min={[...]} max={[...]} />`)
   so the camera guard can warn about clipping (see `camera.md`).
8. Save to `src/library/backgrounds/<Name>.tsx`; props like `{timeOfDay?, variant?}`.
9. **Look at it alone** (still at default camera, then at the dolly extremes).

Lit surfaces (floor/walls that should receive shadows) use
`meshStandardMaterial` + `receiveShadow`; unlit art uses `meshBasicMaterial`.

## 3D Textured Ground + Upright 2D Cardboard Cutouts
To get a rich theater-stage diorama with strong parallax across wide and close shots:
1. **True 3D Textured Ground:** Build the stage floor as a horizontal XZ plane (`rotation={[-Math.PI / 2, 0, 0]}` at `y = FLOOR_Y`) with `meshStandardMaterial` + `receiveShadow` and a deterministic (`mulberry32`) procedural `CanvasTexture` (meadow grass, seamless dirt path, pebbles/cobbles). Size it generously (e.g., `84 × 56`) so zoomed-out wide shots never expose the front or side edges of the ground.
2. **Upright 2D Cardboard Cutouts:** Place houses, trees, and mountains as vertical 2D planes standing on the 3D ground (`position.y = FLOOR_Y + height / 2`) at distinct Z zones (`≥ 0.05` apart: far mountains `-14.5..-11`, mid houses/trees `-7..-3.5`, stage characters `0`, foreground `+2.5`).
3. **Real Silhouette Shadows on 3D Ground:** Give every 2D cutout `<mesh castShadow customDepthMaterial={useSilhouetteDepthMaterial(tex)}>` and `<meshStandardMaterial map={tex} transparent alphaTest={0.5} shadowSide={THREE.DoubleSide} />` so cutouts cast shaped shadows onto the 3D ground instead of floating or casting rectangular box shadows.

## Never Leave the Background Empty (Full-Width World Fill)
Never leave large patches of plain empty sky or blank background on any side of the frame (especially in zoomed-out or panning/orbiting shots):
- **Sky & Atmosphere (`z = -20..-18`):** Add a gradient or rich sky backdrop plus **sun or moon** and **layered 2D clouds** across the upper frame.
- **Full-Width Horizon (`z = -15..-8`):** Fill the entire horizontal span (from far-left to far-right beyond the camera's widest pan/orbit) with **distant mountains/hills, city buildings, or tree lines** so no side ever looks bare or cut off.
- **Mid-ground Framing (`z = -7..-2`):** Balance indoor/outdoor scenes with buildings, trees, fences, lampposts, or distant silhouettes outside windows and doorways.

## Hybrid 3D Objects (Furniture, Vehicles) + 2.5D Characters
When an object is awkward as a flat 2D plane or characters interact between front/back props (e.g., an officer between a chair and desk, a citizen across the desk, or a car/jeep outside):
1. **Build the prop in true 3D** (`src/library/props/<Name>3D.tsx`) using 3D primitives (`boxGeometry`, `cylinderGeometry`, `coneGeometry`) with `castShadow` and `receiveShadow` so it reads from any camera angle.
2. **Sandwich 2.5D characters in Z:** Keep at least `0.05` clearance around the character's Z plane — e.g. 3D chair (`z = -0.88`) → 2.5D officer (`z = -0.36`) → 3D desk (`z = +0.25`) → 2.5D citizen (`z = +0.92`).
3. **Blend with 2D backdrops:** Keep walls, notice boards, skylines, and mountains as upright 2D cardboard planes behind the stage (`z = -3.2..-14.5`).

## Full 3D Mode + Complex 3D Model Verification Loop
This skill works seamlessly in **both 2.5D and full 3D**:
- **3D Characters & 3D Objects:** Whenever a scene calls for full 3D, use true 3D character rigs and rich multi-part 3D objects (`src/library/models/` or `src/library/props/`) instead of flat 2D planes — while keeping the **same camera rules** (`WorldStage` first, `CameraDirector` last, collision guard) and **never leaving the background empty** (always fill sky with sun/moon & clouds and full horizon with mountains/buildings/trees).
- **High-Craft Main 3D Objects:** Main hero objects (vehicles, furniture, architecture, props) must be detailed multi-part 3D assemblies, not single bare boxes.
- **Screenshot → Inspect → Fix Loop (Mandatory for Complex 3D Models):** After building any complex 3D model, render screenshots from key angles (front, 3/4, side) with `scripts/stills.sh` / `npx remotion still`, inspect them visually, and **iterate (fix geometry, alignment, materials, lighting) and re-screenshot until it looks right** before placing it in a scene.

## Importing Pre-Made 3D Models (`.glb`, `.gltf`, `.fbx`, `.obj`)
You can import external 3D models into `public/models/` and animate/render them alongside 2.5D/3D scenes:
1. **Format Preference:** Prefer **`.glb`** (single self-contained binary). For `.gltf`, keep `.bin` and `textures/` together in `public/models/<name>/`. For `.fbx` / `.obj`, use `FBXLoader` / `OBJLoader` (`three/examples/jsm/loaders/...`).
2. **Texture Compatibility:** Browsers do not decode `.tif` or `.tga` textures—convert them to `.png` before loading.
3. **Deterministic Preload (`delayRender`):** Load the model in the Remotion DOM component with `delayRender()` / `continueRender()` and `staticFile('models/...')` **before** mounting `<ThreeCanvas>`, so frame 0 never renders an empty mesh.
4. **Auto-Normalize with `Box3`:** Imported `.fbx`/`.obj`/`.glb` files vary wildly in scale. Use `new THREE.Box3().setFromObject(root)` to scale to target world units, center X/Z, and anchor `-box.min.y * scale` onto `FLOOR_Y`. Traverse meshes and enable `castShadow = true` and `receiveShadow = true`.
5. **Bundle Cache:** After adding new files to `public/models/`, pass `--bundle-cache=false` on the first `npx remotion still` / `render` so Remotion includes the new assets (otherwise `staticFile` will 404).

## Importing Images, 3D-Screen Videos, and 2D Overlays
1. **Images (`.png`, `.jpg`, `.webp`, `.svg`):**
   - Place in `public/images/` (or `public/characters/`). Preload raster images with `THREE.TextureLoader` (`tex.colorSpace = THREE.SRGBColorSpace`) inside `delayRender()`/`continueRender()` before `<ThreeCanvas>` mounts.
   - For `.svg` parts, rasterize onto a 2× `HTMLCanvasElement` → `THREE.CanvasTexture` inside `delayRender()`, and pair with `useSilhouetteDepthMaterial(tex)` for exact cutout shadows.
   - Convert `.tif`/`.tga` images to `.png` first.
2. **Video Inside a 3D Plane / TV / Phone Screen (Frame-Pure):**
   - Avoid raw DOM `<video>` in `THREE.VideoTexture` (parallel Remotion workers can desync or show black frames).
   - Extract frames via `ffmpeg -i clip.mp4 -vf scale=640:360 -q:v 4 public/videos/frames/f_%04d.jpg`, preload with `THREE.TextureLoader` + `delayRender()`, and map `((frame - startFrame) % totalFrames) + 1` onto `<meshBasicMaterial map={tex} toneMapped={false} />`.
3. **2D Overlays Over `<ThreeCanvas>` (PiP, Split-Screen, Typing HUD):**
   - Render 2D overlays as siblings *after* `<ThreeCanvas>` inside `<AbsoluteFill>`—use Remotion's `<OffthreadVideo>` or `<Img>` with `staticFile(...)` for crisp video/image overlays, or HTML/CSS cards driven by `useCurrentFrame()` for typing formulas and callouts.
4. **Bundle Cache:** Always pass `--bundle-cache=false` on the first render after adding new files under `public/`.

## Billboarding 2D Objects (Prevent Cardboard Edge-On Look)
Whenever the camera orbits, rotates, or pans strongly across a 2.5D/3D scene, fixed flat 2D planes can turn edge-on and look like thin cardboard cutouts. Wrap 2D objects in `<Billboard>` (`import {Billboard} from '../engine'`) **wherever needed** so they automatically face the camera:
- **Cylindrical (`mode="cylindrical"`, default):** Rotates on the **Y-axis only** (`Math.atan2(camX - posX, camZ - posZ)`), keeping the object planted upright on the ground. Use for **trees, bushes, 2D characters, lampposts, and ground signs**.
- **Spherical (`mode="spherical"`):** Copies `camera.quaternion` so the plane faces the camera on **all axes (pitch + yaw)**. Use for **floating icons, particles, sun/glow sprites, and 3D HUD callouts**.
- **When NOT to billboard:** Keep walls, buildings, fences, roads, and room furniture as fixed planes or true 3D geometry so architectural perspective stays grounded.
- **Pan-Only Behavior:** With `mode="cylindrical"`, lateral `panX` movement causes slight natural parallax rotation toward `camera.position`; `mode="spherical"` stays completely unrotated if the camera only pans without rotating. If a cylindrical object must stay flat during pure lateral pan, copy `camera.rotation.y` instead of `atan2` to `camera.position`.

---

## Environment Palette, Focal Hierarchy & Prop Silhouette Rules (Additive)
Apply these design rules to every 3D/2.5D environment and surrounding prop:
- **Complementary Palette & No Crushed Blacks:** Pair warm oranges/reds against cool teals/blues at medium brightness; avoid pure `#000000` crushed blacks so shadows retain readable form.
- **Focal Hierarchy:** Always make the **main story object the brightest and most detailed item** in the frame compared to background clutter.
- **No Coplanar Faces & Dynamic Texture Cache Keys:** Never place doors, signs, or plinths coplanar with a wall (offsets `>= 0.02–0.05` prevent z-fighting/shimmer), and include every changing visual state (e.g., stamps, lit signs, wear) in procedural `CanvasTexture` cache keys.
- **Tapered Posts & Flared Bases:** Never leave lamp posts, poles, or pillars as plain straight cylinders—taper shafts (`top/bottom radius 0.55–0.6`) and give bases a flared foot (`~2x` post radius).
- **Props With Attitude:** Flare bins outward like buckets, taper hydrants upward, and give vehicles a forward-leaning silhouette (`~35°` raked windshield, crowned rear roof, dipping hood).
- **Hero Bevel (`>= 6%`) & Silhouette First:** Keep large background blocks crisp, but give small hero props at least `6%` bevel/roundness—and improve the **main silhouette** rather than adding noisy extra bolts or trim.
