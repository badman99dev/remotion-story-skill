# Rule 4 — Baked physics, guarded IK, detachable props

**Why:** frames render in parallel, so no engine may run live. Bake once, sample
by frame. IK without a reach guard tears limbs off the body.

All of this is in `src/engine/physics` — pure functions.

## Matter.js: bake once, sample by frame
```ts
import {bakePendulum, samplePendulum} from '../engine';
const PENDULUM = bakePendulum({frames: 150, fps: 30, links: 3, startAngleDeg: 40});  // module scope
// in the component (pure lookup, no engine at render time):
const p = samplePendulum(PENDULUM, frame);
```
Defaults that matter (and why):
- `frictionAir: 0.0005`, constraint `damping: 0` — higher values kill the swing in ~1 s.
- `gravity: 0.1` — Matter's gravity is in px/step²; at `1` a short chain outruns the sample rate and the solver eats the energy.
- Sub-steps ≤ 16.667 ms per frame — so fps never changes the simulated path.
- Initial displacement ≥ 35° so the swing reads on camera.
- y is down in Matter: `threeY = anchorY - matterY`.

## Parent-controlled child locks — `solveBoneChain`
Parent declares what its child may do. Modes: `free` (clamp to `[minDeg,maxDeg]`),
`rigidLock` (child local = 0°, e.g. weapon hold), `worldStabilize` (child
counter-rotates to keep a world angle, e.g. flat foot).

Typical starting limits (tune to the character's design, don't treat as law):

| Parent → child | Lock |
| --- | --- |
| shoulder → elbow | free, ~[0°, 145°] |
| elbow → wrist | free, ~[-20°, 60°] |
| hip → knee | free, ~[-140°, 0°] (bends one way only) |
| knee → ankle | worldStabilize, ~[-45°, 45°], target = foot-roll angle |

Violations are clamped and reported both via `console.warn` (deduped) and in
`result.warnings` — **render those warnings on screen** in debug mode, because
browser console output is not forwarded to the Remotion CLI.

## Two-bone IK with reach guard
```ts
const ik = solveTwoBoneIKRig({x: dx, y: dy}, upperLen, foreLen, {allowStretch: true, label: 'armR'});
const tip = fk2BoneRig(shoulder, ik.shoulderAngle, ik.elbowAngle, upperLen * ik.stretch, foreLen * ik.stretch);
```
Rig convention: bones point −y at 0 rad and rotate toward +x for positive
angles (`solveTwoBoneIKRig`); `solveTwoBoneIK` is the generic version.

| Case | Behaviour |
| --- | --- |
| `dist > len1+len2`, `allowStretch:false` | straight-locks, stays attached, `clamped=true` |
| `dist > len1+len2`, `allowStretch:true` | lengths scale up to 1.15× so the tip lands on target |
| beyond `maxStretch × reach` | clamped + warning |
| `dist < |len1−len2|` | over-bend lock + warning |

Chains > 2 bones: `fabrik` (pure math, deterministic). Treat every
`⚠️ Bone Reach Warning` as a signal to fix the *animation* (move the target or
the character), not just to tolerate the clamp.

IK targets must be expressed in the **character's own space** (e.g. relative to
the pelvis). Your character component should expose a pair of pure helpers:
`handWorld(frame, position, facing, opts)` and `worldToLocal(point, position, facing)`
so scenes can bind a hand to a prop's world point either way — the engine's
`charToWorld` / `worldToChar` / `fkChain` do the math; see `joints-and-holding.md`.

## `<DetachableProp>` — world-coordinate handoff
For anything thrown/released (chakra, arrow, ball, sword): rides a joint until
`releaseFrame`, then flies in **world space** with no frame jump.

| Prop | Meaning |
| --- | --- |
| `attachTo(frame?)` | pure world transform of the joint (pass the frame so the launch sample at `releaseFrame` is exact) |
| `releaseFrame` | frame it lets go |
| `reattachFrame?` | frame it is caught again |
| `flightFn(elapsed, launch)` | world path after release (`elapsed=0` on the release frame) |
| `children` / `angle` | prop art / Z-rotation in radians |

`attachTo` and `flightFn` **must be pure** (parallel workers must compute an
identical launch sample). If `flightFn(0)` doesn't start on the launch
transform it is auto-shifted and logs a `Detachable Prop Warning` — fix your
curve so it starts there by construction.

## `<BowRig>` / `solveBowRig` — a worked example of a two-hand prop
Mechanics only (the drawn bow is placeholder art — restyle it): 2 fixed tip pins
+ 1 movable `nockPin`; the string is 2 segments so pulling the nock makes a V;
at `releaseFrame` the arrow delinks (via `DetachableProp`), the draw hand recoils
off the string, the grip hand keeps holding the bow; after release the nock rings
with a damped twang `sin(t·45)·exp(−t·8)`. Bind **both** hands (`gripWorld` →
left-hand IK, `handWorld` → right-hand IK) or the bow floats. Hands belong to the
character; the prop only publishes world points. Use this as the pattern for any
two-hand prop (sword grip, rope pull).
