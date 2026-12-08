# Rule 6 — Stage first, camera last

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
  enableCollisionGuard?: boolean;       // default false — turn on
  clearance?: number;                   // default 0.8
}
```
- **Smooth curves only**: `Easing.bezier(0.25, 0.1, 0.25, 1)`. Linear camera motion reads robotic.
- **`2.5d` locks yaw/pitch to 0** — flat planes stay flat. Only X (pan), Y (crane) and Z (dolly) move. Use `3d` only when the scene is truly 3D.
- Choose moves from **story intent** (push in on a realization, pan to follow a walk, hold on a wide for scale), not to show off presets.

## Collision guard
Solid environment registers a box: `<Collider name="Pahad2" box={new THREE.Box3(...)} />`.
Each frame, a camera inside any box expanded by `clearance` is clamped to the
nearest safe face and warns:
`[CameraGuard] frame 42: camera clipped into "Pahad2" → clamped to safe boundary`.
Fix the **path** before the final render; clamping is a safety net, not a plan.
`<GuardHud>` (HTML overlay outside the canvas) can display the warnings in
debug stills/preview.

## Gotcha: field of view
`<ThreeCanvas>` (react-three-fiber) defaults to `fov = 75`. `CameraRig` pins
`fov = 50`; if you ever build your own camera, pin it or the scene won't fill
the frame the way the layers were sized for.
