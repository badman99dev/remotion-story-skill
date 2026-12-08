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
7. **Register colliders** for solid environment (`<Collider name box={Box3} />`)
   so the camera guard can warn about clipping (see `camera.md`).
8. Save to `src/library/backgrounds/<Name>.tsx`; props like `{timeOfDay?, variant?}`.
9. **Look at it alone** (still at default camera, then at the dolly extremes).

Lit surfaces (floor/walls that should receive shadows) use
`meshStandardMaterial` + `receiveShadow`; unlit art uses `meshBasicMaterial`.
