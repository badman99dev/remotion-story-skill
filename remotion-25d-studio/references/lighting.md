# Rule 7 — Scene Lighting, Anti-Cardboard Shadows & Reflections

> **Outdoor / Night vs. Indoor / Close-Up:** Choose the lighting rig based on the scene type before placing lights.

## 1. Outdoor Sky & Night Scenes (Low Default Visibility + Visible Main Light Source)
- **Keep default ambient/fill visibility low** whenever the sky is visible outdoors or the scene is set at **night**—do **not** flood the scene with a bright frontal `<StageLight>` behind the camera (that creates unnatural backward shadows).
- **Visible Main Light Source:** Align the primary `castShadow` `<directionalLight>` (or `<pointLight>` for lamps/fires) directly with the **visible light source in the sky/scene** (the **Sun** during day, **Moon / Streetlamp / Fire** at night) so all shadows fall naturally away from it.
- **Very Soft Camera-Side Fill:** Add only a gentle, **non-shadow-casting** camera-side fill (`intensity: 0.35–0.45` for day, `0.15–0.25` for night, `castShadow={false}`) plus a subtle `hemisphereLight` so front faces of subjects stay readable without washing out shadows or night mood.
- **Real Sun & Sky Shader (No Flat Yellow Disks):** For outdoor skies, use a 360° `THREE.ShaderMaterial` (`BackSide`) sky dome with Rayleigh gradient, procedural FBM wispy clouds, and radial Mie/corona sun scattering (`pow(sunDot, ...)` + tone-mapped white core)—never a flat yellow circle with a low-opacity halo sphere.

## 2. Exception: Indoor Scenes & Close-Up Shots (Pre-Lit for Clarity)
- For **indoor scenes** and **close-up shots**, keep **clean, well-lit visibility from the start** (using frontal `<StageLight>` or balanced indoor key + fill lights) so character faces, expressions, hands, and prop details read clearly without dark muddiness.

## 3. 2.5D Frontal Cone (Cardboard Cutout Scenes)
**Why:** in 2.5D flat-plane scenes, a side key light turns each plane into a razor-thin "cardboard edge" shadow. A frontal key light with soft silhouette shadows reads as a theater stage.

| Axis | Allowed |
| --- | --- |
| Yaw | −12° … +12° |
| Elevation | +10° … +25° |
| Distance Z | +10 … +15 (audience side) |

`<StageLight yawDeg elevationDeg z aim />` clamps requests outside the cone and logs `⚠️ Light Angle Warning: Clamped to frontal stage cone…`. `resolveStageLight()` is the pure version.

Warm default palette (override per mood, e.g. night): ambient `#fff5e4` @ 0.65, key `#ffe4b5` @ 1.2 — see `STAGE_PALETTE`.

## 4. Two Silent Shadow Bugs
1. **Flat planes cast no shadow** — single-sided planes are culled in the shadow pass. Every 2D caster needs `castShadow` on `<mesh>` **and** `shadowSide={THREE.DoubleSide}` on its material (`<meshStandardMaterial shadowSide={THREE.DoubleSide} />`).
2. **Textured cutouts cast a full rectangle** — give them `customDepthMaterial={useSilhouetteDepthMaterial(map)}` (alphaTest 0.5) so the shadow follows the sprite's alpha.

## 5. Surfaces & Contact Shadow
- Surfaces that should *show* shadows: `meshStandardMaterial` + `receiveShadow`.
- Unlit art (`meshBasicMaterial`) ignores light on purpose (stays flat color) but still **casts** shadows once the two props above are set.
- Canvas needs `shadows="soft"` (or `shadows`) on `<ThreeCanvas>`.
- `<ContactShadow x y z radius opacity bounce />` — a soft radial blob at `groundY + 0.02` under the feet; feed `bounce` from the character's pelvis bob.

## 6. Reflections & Frame 0–4 Warm-Up Rules
- **Synchronous `PMREMGenerator` (`useMemo`, NEVER `useEffect`):** Build `scene.environment` (`RoomEnvironment`) inside `useMemo` (or gate async HDRIs with `delayRender()` / `continueRender()`) so reflections exist on Frame 0.
- **Pre-Warm `Reflector` / `CubeCamera`:** In `useLayoutEffect`, force an initial pass before Frame 0 so planar/cube reflections don't stay black on frames 0–4. Never use `@react-three/drei`'s `<MeshReflectorMaterial>` (`useFrame` breaks determinism).
- **No White-Out:** Cap `scene.environmentIntensity <= 0.45` (`<= 0.28` for soft satin 3D characters), and set `envMapIntensity={0}` on all matte ground, grass, mountains, sky, and walls.

### Material-Realistic Reflection Strength & Sharpness (Never Mirror-Sharp Everywhere)
Match both **reflection intensity (`envMapIntensity` / `Reflector` opacity)** and **reflection sharpness (`roughness` / `clearcoatRoughness`)** to the real-world material—never make water, wet floors, or painted objects look as razor-sharp as a glass mirror:

| Surface / Material | `roughness` | `metalness` | `envMapIntensity` / `Reflector` | Reflection Feel |
| --- | --- | --- | --- | --- |
| **Mirror / Chrome** | `0.00–0.03` | `0.95–1.0` | `1.2–1.5` (sharp `Reflector`) | Razor-sharp, near-100% reflection |
| **Water (Lake / Pond / Puddle)** | `0.06–0.16` | `0.05–0.15` | `Reflector` under rippled semi-transparent water (`opacity: 0.55–0.70`) | Bright reflection broken softly by ripples, not a flat mirror |
| **Polished Marble / Wet Road** | `0.22–0.38` | `0.0–0.10` | `0.45–0.75` (dark `Reflector` + `0.65–0.78` floor opacity) | Soft, diffused floor reflection |
| **Car Paint / Ceramic / Glossy Metal** | `0.20–0.35` | `0.35–0.65` | `0.7–1.0` (`clearcoat: 0.7–0.9`, `clearcoatRoughness: 0.12–0.22`) | Smooth specular highlight, soft wrap |
| **Soft Satin 3D Characters / Wood** | `0.45–0.72` | `0.0–0.08` | `0.12–0.28` (no `clearcoat`) | Gentle satin sheen, zero plastic glare |
| **Grass / Soil / Matte Stone / Cloth / Sky** | `0.88–0.98` | `0.0` | `0` | Zero reflection |
