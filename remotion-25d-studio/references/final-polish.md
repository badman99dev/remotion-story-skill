# Final Polish Pass (After Scene & Camera Are Complete)

Run this **Final Polish Pass** once all characters, props, acting, and `CameraDirector` are finished—right before the final preflight & render—to make the video eye-catching, richly detailed, and high-retention (especially for Reels/Shorts).

## 1. Character Polish (Face & Outfit Detailing)
- **Face:** Add soft **cheek blush (`gaal me lalima`)** via a radial gradient when it suits the character, bright **eye catchlights** (white specular dots), subtle nose/chin shading, and warm skin gradients instead of flat single-color fills.
- **Clothes & Shoes:** Upgrade flat outfits with **buttons, stitched collars, pockets, belts + metallic buckles, fabric fold shading**, and detailed shoes (soles + laces).
- **Color Upgrade:** Use rich, high-contrast palettes so characters separate cleanly from the background.

## 2. Micro-Detailing & Natural Background
- **Object & Ground Textures:** Use deterministic procedural `CanvasTexture`s (grass blades, stone/cobble tiles, wood grain, cloth weave) instead of flat untextured colors.
- **Extra Environment Props:** Enrich the background with flowering bushes, glowing lanterns/lamps, fences, clouds, sun/moon glow, and floating `<Billboard mode="spherical">` sparkle/pollen particles so the world feels alive.
- **Shadows:** Ensure `castShadow`, `receiveShadow`, and `useSilhouetteDepthMaterial` (for 2D cutouts) are active.

## 3. Sun & Floor Reflections (Modern / Shiny Objects)
- **Modern & Metallic Objects (Cars, UFOs, Gold Coins, Silver/Chrome, Gems):**
  - Mount `RoomEnvironment` (`three/examples/jsm/environments/RoomEnvironment.js`) via `THREE.PMREMGenerator` on `scene.environment` so shiny surfaces catch crisp sun/studio reflections.
  - Use `meshPhysicalMaterial` with `clearcoat: 1.0`, `clearcoatRoughness: 0.05`, `metalness: 0.55–0.95`, `roughness: 0.08–0.18`, and `envMapIntensity: 1.5–2.0`.
- **Floor Reflections:**
  - For polished plazas, wet streets, or glossy floors, place a Three.js `Reflector` (`three/examples/jsm/objects/Reflector.js`) slightly below (`y = 0.005`) a semi-transparent textured floor (`opacity: 0.62`, `roughness: 0.18`).

## 4. ⚠️ Overexposure / White-Washout Problem & Fix (CRITICAL)
Adding `RoomEnvironment` + extra rim lights + `Reflector` on top of `StageLight` can easily **overexpose** the scene—making character faces, jackets, grass, and floors blow out to **washed-out white** when the camera rotates head-on.

**Always apply these 5 fixes whenever using `RoomEnvironment` + `Reflector`:**
1. **Zero `envMapIntensity` on Matte Surfaces:** Set `envMapIntensity={0}` and `roughness={0.9–0.98}` on **all 2D characters, grass, mountains, and matte walls** so `RoomEnvironment` only affects metallic/clearcoat objects.
2. **Cap `scene.environmentIntensity`:** Set `scene.environmentIntensity = 0.45` (not `1.0`).
3. **Never Stack Extra Main Lights on `StageLight`:** Do **not** add extra `directionalLight` or `ambientLight` on top of `<StageLight>`. Keep accent/rim `pointLight`s gentle (`intensity: 0.5–0.8`).
4. **Keep `Reflector` & Plaza Dark:** Use a dark `Reflector` tint (`color: 0x334155`) and dark slate/obsidian stone (`#1e293b`), **never** pale gray (`#cbd5e1` / `0x94a3b8`), or the floor will reflect bright sky and look washed-out white.
5. **Verify Mid-Orbit Stills:** Always inspect a screenshot at the **front-facing / mid-orbit frame** (`npx remotion still`) with `view_file` to confirm skin tones, blush, and colors stay rich and never clip to white.
