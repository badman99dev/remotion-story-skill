# Rule 7 — Frontal stage light and anti-cardboard shadows

**Why:** in 2.5D everything is a flat plane. A key light from the side or above
turns each plane into a razor-thin "cardboard edge" shadow and the diorama reads
as cut paper. A frontal key light with soft silhouette shadows reads as a
theater stage.

## Frontal cone (the key light must stay inside)

| Axis | Allowed |
| --- | --- |
| Yaw | −12° … +12° |
| Elevation | +10° … +25° |
| Distance Z | +10 … +15 (audience side) |

`<StageLight yawDeg elevationDeg z aim />` clamps requests outside the cone and
logs `⚠️ Light Angle Warning: Clamped to frontal stage cone…`. If you see that
warning, change your request — don't ignore it. `resolveStageLight()` is the
pure version.

Warm default palette (override per mood, e.g. night): ambient `#fff5e4` @ 0.65,
key `#ffe4b5` @ 1.2 — see `STAGE_PALETTE`.

## Two silent shadow bugs
1. **Flat planes cast no shadow** — single-sided planes are culled in the shadow
   pass. Every 2D caster needs `castShadow` on `<mesh>` **and** `shadowSide={THREE.DoubleSide}` on its material (`<meshStandardMaterial shadowSide={THREE.DoubleSide} />`).
2. **Textured cutouts cast a full rectangle** — give them
   `customDepthMaterial={useSilhouetteDepthMaterial(map)}` (alphaTest 0.5) so
   the shadow follows the sprite's alpha.

## Surfaces
- Surfaces that should *show* shadows: `meshStandardMaterial` + `receiveShadow`.
- Unlit art (`meshBasicMaterial`) ignores light on purpose (stays flat color)
  but still **casts** shadows once the two props above are set.
- Canvas needs `shadows="soft"` on `<ThreeCanvas>`.

## Contact shadow
`<ContactShadow x y z radius opacity bounce />` — a soft radial blob at
`groundY + 0.02` under the feet. Feed `bounce` from the character's pelvis bob
so it breathes with the walk and never looks glued on.
