# Rule 6 — Stage first, camera last (2.5D & 3D)

> Camera rules stay the **same across both 2.5D and full 3D** scenes (only `mode` switches between `'2.5d'` and `'3d'`).

**Why:** if you bend character motion to suit a camera angle, acting bugs hide
until the camera changes. The cast acts in its world; the camera only records.

## Three phases
1. **Diorama & cast** in world coordinates. No camera code.
2. **Animate the full story** with `<Sequence>`s. Check on a **static wide**
   camera that the acting reads in 3D (use `scripts/stills.sh`).
3. **Record**: add the camera only after the stage is locked.

Every scene file has two components, in this order:
- `WorldStage` — diorama, cast, props, VFX, all timeline animation. No camera, no `useThree`.
- `CameraDirector` — `<CameraRig mode="2.5d" enableCollisionGuard />` and nothing else.
(`assets/templates/Scene.template.tsx` has the skeleton.)

## `CameraRig`
```ts
interface CameraRigProps {
  mode?: '2.5d' | '3d';                 // default '2.5d'
  preset?: 'dramaticZoom'|'pan'|'crane'|'dollyZoom'|'orbit3D'|'handheldFloat'|'impactShake';
  zoom?: [number, number, number];      // camera Z keyframes (dolly)
  lookY?: [number, number, number];     // crane / tilt
  panX?: [number, number, number];      // lateral slide
  orbit?: [number, number];             // yaw start→end (3d only)
  keyframeRatios?: [number, number, number]; // where from/mid/to sit in the shot; default [0, 0.3, 1]
  enableCollisionGuard?: boolean;       // default false — turn on
  clearance?: number;                   // default 0.8
}
```
- **Smooth curves only**: `Easing.bezier(0.25, 0.1, 0.25, 1)`. Linear camera motion reads robotic.
- **`2.5d` locks yaw/pitch to 0** — flat planes stay flat. Only X (pan), Y (crane) and Z (dolly) move. Use `3d` only when the scene is truly 3D.
- Choose moves from **story intent** (push in on a realization, pan to follow a walk, hold on a wide for scale), not to show off presets.

## Shot timing
`CameraRig` times its keyframes against `useVideoConfig().durationInFrames`.
Inside a `<Sequence durationInFrames={N}>` Remotion reports **N** (the
Sequence's length), and `useCurrentFrame()` is local to it, so wrap each shot in
a Sequence with an explicit `durationInFrames`. Without one, the duration is
"everything left in the composition", and the move stretches over the wrong length.
Tune the hold-then-move rhythm per shot with `keyframeRatios`.

## Collision guard
Solid environment registers a box: `<Collider name="Pahad2" min={[-30, -2.2, -15]} max={[30, 8, -11.5]} />`.
Each frame, a camera inside any box expanded by `clearance` is clamped to the
nearest safe face and warns:
`[CameraGuard] frame 42: camera clipped into "Pahad2" → clamped to safe boundary`.
Fix the **path** before the final render; clamping is a safety net, not a plan.
The look-ray test is an exact ray/box intersection (thin walls can't slip
through) and only applies to colliders marked `blocksLook`.

`<GuardHud camera={sameProps} />` (HTML overlay, placed after `<ThreeCanvas>`)
recomputes the same camera with the pure `resolveCamera()` + `guardCamera()` and
prints warnings in debug stills. Put the `<Collider>` elements **outside** the
canvas (they're invisible) so the registry is filled before the HUD renders.

## Gotcha: field of view
`<ThreeCanvas>` (react-three-fiber) defaults to `fov = 75`. `CameraRig` pins
`fov = 50`; if you ever build your own camera, pin it or the scene won't fill
the frame the way the layers were sized for.

## Multi-spot parallax choreography (Wide → Spot A → Spot B)
When multiple scenes or story beats share the same 3D textured ground:
1. Animate all spots concurrently inside `WorldStage` first (no camera code).
2. In `CameraDirector`, start **zoomed out** (`zoom[0]`, e.g. `17.5`) to establish the 3D ground, distant mountains, houses, and all story spots.
3. **Dolly/zoom in** (`zoom[1]`, `panX[1]`) to the active story spot, then **glide/pan across the 3D ground** (`panX[2]`) to the next spot. Because the 3D ground, characters (`z=0`), houses (`z=-3.5..-7`), and mountains (`z=-11..-14.5`) sit at different depths, the camera glide creates natural multi-layer parallax.

## Hybrid 3D + 2.5D orbit showcase
When a scene combines true 3D furniture/vehicles with 2.5D characters, a gentle `mode="3d"` `orbit3D` move (e.g. `orbit={[0.22, -0.35]}`, `elevationDeg={15}`) reveals the 3D depth of tables, chairs, and vehicles while keeping 2D cardboard backdrops readable.
