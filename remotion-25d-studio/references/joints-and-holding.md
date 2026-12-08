# Joints, and how characters hold things

Read this before rigging a character or making anything a character carries,
throws, catches or hands over.

## 1. What a joint is
A joint is a **pivot point** where one bone rotates relative to its parent. In
code: a `<group>` placed exactly on that point, with `rotation={[0,0,angle]}`.
Everything inside the group (the bone's art, and the *next* joint's group)
rotates with it. A rig is just groups nested parent → child:

```
pelvis → torso → head
pelvis → hip → knee → ankle           (each leg)
torso  → shoulder → elbow → wrist     (each arm)  → grip point (end of the hand)
```
**Local vs world:** a joint's `rotation` is *local* (relative to its parent). Its
*world* angle is the sum of all parent angles. Foot-flat-on-ground is a *world*
requirement, so the ankle needs `worldStabilize` (see `physics-ik.md`).

## 2. Conventions (the engine's math assumes these)
- A bone points **−y (down)** at angle 0; a **positive angle rotates toward +x**.
- Angles in `solveBoneChain`/IK are degrees/radians as named in the API; JSX `rotation` is radians.
- **Pivot point:** where the bone *physically bends* — shoulder ball, elbow crease,
  hip, knee, ankle. Read it off the art: for a sliced part, the pivot is where it
  overlaps its parent; express it as a fraction of the image (e.g. top-center
  for an upper arm) and offset the mesh so that point sits on the group origin.
- Bone art is offset `-length/2` below its pivot (see `character-design.md`).
- Mirror the far side: negate angles that would cross the body.

## 3. One source of truth for the pose
Write **one pure function** `solveRig(action, frame, fps, ikTargets, …) → pose`
(all joint angles). The renderer reads `pose` to set rotations; every helper
(hand world position, IK, prop attach) calls the **same** function.
**Why:** if the renderer and the "where's the hand" helper compute angles
separately, the held item drifts off the hand the moment one is edited.

```ts
const pose = solveRig(action, frame, fps, ik);
const wristLocal = fkChain(shoulderPoint, [pose.sh, pose.el], [upperLen, foreLen]).at(-1);
const gripLocal  = fkChain(shoulderPoint, [pose.sh, pose.el, pose.wr], [upperLen, foreLen, handLen + gripExtra]).at(-1);
```
Engine helpers: `fkChain`, `charToWorld`, `worldToChar` (`src/engine/rig/space.ts`).

## 4. Define a grip point per hand
The **grip point** is where an item's handle sits: the palm/fist center, which
is usually a bit past the wrist along the hand bone (`handLen + gripExtra`).
Each character exports it:

```ts
export const handWorld = (frame, placement, opts: {side?: 1|-1; point?: 'wrist'|'grip'}) => {
  const pose = solveRig(opts.action, frame, fps, opts.ik);
  const p = fkChain(shoulderOf(opts.side), anglesOf(pose, opts.side), lengths(opts.point)).at(-1);
  return charToWorld(placement, p, opts.point === 'grip' ? GRIP_Z : WRIST_Z);   // z: hand layer + 0.05
};
```
Every **item** also defines its own **grip anchor** (the handle point, in the
item's local space) and places its art so that anchor is at the item group's origin.
Holding = "item origin sits on hand grip point".

## 5. Two ways to hold — pick by what happens next

**A. Carried (will stay in the hand):** make the item a **child of the hand's
group** (inside the wrist joint's group, at the grip offset). It inherits every
rotation for free, can't drift, and works with `rigidLock` (child local angle =
0° so the weapon doesn't flop). Use for: sword while fighting, bag, phone, torch.

**B. Handed off (leaves the hand, or switches holder):** keep the item in
**world space** and compute its transform each frame with a pure
`attachTo(frame)` that returns the hand's world grip point + angle (via
`handWorld`). Wrap it in `<DetachableProp>`. Use for: throw, drop, catch, hand-over.

Rule: if the item will *ever* leave the hand in this scene, use B from frame 0 —
switching from A to B mid-scene causes a pop.

## 6. Layering (z-order) of hand and item
Keep 0.05 steps (Rule 2). Typical: item **in front of** the palm for a fist-grip
(`handZ + 0.05`), **behind** the fingers/hand when the hand should wrap over it.
Decide per item and per camera side; with `facing = -1` the layer order stays the
same (mirroring is on x only). Two-handed items: the second hand sits one more
0.05 step above the item so both hands are visible.

## 7. One hand vs two hands
- **One hand:** the grip hand is driven by the clip's own pose (A) or by IK to the
  item's world grip (B): `ikTarget = worldToChar(placement, itemGripWorld)`.
- **Two hands:** one hand is the **primary** (owns the item: `attachTo` follows it).
  The **secondary** hand is IK-driven to the item's *secondary grip* in world space:
  `ikTargetL = worldToChar(placement, itemSecondaryGripWorld(frame))`. Secondary grip
  is a second anchor on the item (foregrip, bow limb, rope above the first hand).
  Use `allowStretch` sparingly — a long reach means the item is too far; move it.
- Bind **both** or the item floats (this is the `BowRig` lesson).

## 8. Lifecycle: pick up → carry → release → catch → hand over
Model the item's holder as a **pure function of frame**, not as component state:

```ts
type Holder = {kind: 'ground'; pos: V3} | {kind: 'hand'; who: 'A' | 'B'; side: 1 | -1};
const holderAt = (f: number): Holder =>
  f < T_PICKUP   ? {kind: 'ground', pos: GROUND_POS} :
  f < T_HANDOVER ? {kind: 'hand', who: 'A', side: 1} :
  f < T_DROP     ? {kind: 'hand', who: 'B', side: -1} :
                   {kind: 'ground', pos: DROP_POS};
const itemTransformAt = (f: number) => { const h = holderAt(f); /* ground → pos; hand → handWorld(...) */ };
```
- **Pick up:** animate the hand to the item *first* (IK target = item world grip, easing in over ~8–12 frames); switch holder at the frame the fingers close (`T_PICKUP`). The hand is already at the item, so no jump.
- **Put down / drop:** reverse: hand lowers the item to the target, holder switches to `ground` when it touches (or let it fall: world-space `flightFn` with gravity, baked or analytic — pure of elapsed frames).
- **Hand-over (A → B):** drive **both** characters' IK targets to the *same world point* (a meeting point) for a few frames before `T_HANDOVER`; switch holder when both grips coincide. Zero pop by construction.
- **Release (throw):** `<DetachableProp releaseFrame>`; give `flightFn` an initial velocity equal to the hand's motion at release — estimate it as
  `(attachTo(release) − attachTo(release−1))` per frame — so the throw continues the swing instead of starting from rest.
- **Catch:** `reattachFrame`; the catching hand's IK target must reach the item's flight position at that frame (pure function of frame again), otherwise it snaps.

## 9. Checks (look at stills; don't assume)
- Item grip point coincides with the hand's grip point at: start of hold, mid-action, extremes of the arm swing, and the frame before/after every holder change.
- No pop at pick-up, hand-over, release, catch (compare the frame before and after).
- Both hands visible and bound for two-hand items; no floating item.
- Item rotates with the hand when carried (A) and keeps its angle sensibly when released (B).
- Mirrored (`facing = -1`) version still holds correctly.
